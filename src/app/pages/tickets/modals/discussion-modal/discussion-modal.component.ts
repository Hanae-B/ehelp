import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TicketService } from '../../../../services/ticket.service';
import { FirebaseTicketService } from '../../../../services/firebase-ticket.service';
import { AuthService } from '../../../../services/auth.service';
import { RoleService } from '../../../../services/role.service';
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot,
  serverTimestamp,
  deleteDoc,
  doc,
  getDoc,
  getDocs
} from '@angular/fire/firestore';

interface CustomMessage {
  content: string;
  sender: string;
  time: string;
  liked?: boolean;
  disliked?: boolean;
  isFavorite?: boolean;
  replyTo?: string;
}

interface Message {
  liked?: boolean;
  disliked?: boolean;
  isFavorite?: boolean;
  replyTo?: string;
}

interface TicketDiscussionData {
  messages: Message[];
  customMessages: CustomMessage[];
  isMainMessageFavorite: boolean;
  isTicketPinned: boolean;
}

interface FirebaseMessage {
  id?: string;
  content: string;
  sender: string;
  senderRole: string;
  senderEmail: string;
  senderUid: string;
  ticketId: string;
  timestamp: any;
  replyTo?: string;
}

@Component({
  selector: 'app-discussion-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './discussion-modal.html',
  styleUrl: './discussion-modal.css'
})
export class DiscussionModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() ticket: any;
  @Output() close = new EventEmitter<void>();
  @Output() ticketPinToggled = new EventEmitter<{ticketId: string, isPinned: boolean}>();

  currentUser: any;
  userRole: string = '';

  message = '';
  messages: Message[] = [];
  customMessages: CustomMessage[] = [];
  isMainMessageFavorite = false;
  isTicketPinned = false;
  
  // Nouvelles propriétés pour les fonctionnalités
  showEmojiPicker = false;
  replyingTo: string | null = null;
  isBold = false;
  isItalic = false;
  isList = false;



  
  // ✅ Nouvelle propriété pour les messages Firebase
  firebaseMessages: FirebaseMessage[] = [];
  private messagesListener: any = null; // Pour gérer le listener


  // Liste d'emojis populaires
  emojis = ['😊', '😂', '👍', '❤️', '😢', '😮', '😡', '👏', '🎉', '💯', '🔥', '⭐', '✅', '❌', '📝', '📎', '💡', '⚠️', '🚀', '🎯'];

constructor(
    private ticketService: TicketService,
    private firebaseTicketService: FirebaseTicketService,
    private authService: AuthService,
    private roleService: RoleService
  ) {}

ngOnInit(): void {
  this.currentUser = this.authService.getCurrentUser();
  this.userRole = this.currentUser?.role || this.roleService.determineUserRole(this.currentUser?.email || '');
}

// Méthodes de permissions
canPinTickets(): boolean {
  // Admin peut épingler tous les tickets
  if (this.roleService.hasRole(this.currentUser, 'admin')) {
    return true;
  }
  
  // ✅ CORRECTION : Technicien peut épingler les tickets qui lui sont assignés
  if (this.roleService.hasRole(this.currentUser, 'technician')) {
    return this.ticket && this.ticket.assignedToEmail === this.currentUser.email;
  }
  
  // User peut épingler ses propres tickets
  if (this.ticket && this.ticket.createdBy === this.currentUser?.uid) {
    return true;
  }
  
  return false;
}


canDeleteMessages(): boolean {
  return this.roleService.hasRole(this.currentUser, 'admin') || 
         this.roleService.hasRole(this.currentUser, 'technician');
}


canDeleteMessage(message: FirebaseMessage): boolean {
  if (!this.currentUser) return false;
  
  // Admin peut supprimer tous les messages
  if (this.userRole === 'admin') return true;
  
  // L'auteur peut supprimer son propre message
  return message.senderUid === this.currentUser.uid;
}



// ✅ Supprimer un message
async deleteMessage(message: FirebaseMessage): Promise<void> {
  if (!message.id || !this.canDeleteMessage(message)) return;
  
  const confirmed = confirm('Are you sure you want to delete this message?');
  if (!confirmed) return;
  
  try {
    const firestore = this.firebaseTicketService.getFirestore();
    await deleteDoc(doc(firestore, 'ticketMessages', message.id));
    console.log('✅ Message supprimé:', message.id);
  } catch (error) {
    console.error('❌ Erreur suppression message:', error);
  }
}

  // Stockage des données de discussion par ticket ID
  private static ticketDiscussions: Map<string, TicketDiscussionData> = new Map();

  // ✅ ngOnChanges pour charger les messages
ngOnChanges(changes: SimpleChanges): void {
  if (changes['ticket'] && this.ticket?.id) {
    this.loadTicketDiscussion();
    this.loadMessagesFromFirebase(); // Charger les messages Firebase
  }
  
  if (changes['isOpen']) {
    if (!this.isOpen) {
      this.resetEditorState();
      this.message = '';
      // Nettoyer le listener quand on ferme la modal
      this.cleanupMessagesListener();
    } else {
      this.resetEditorState();
    }
  }
}

private cleanupMessagesListener(): void {
  if (this.messagesListener) {
    this.messagesListener();
    this.messagesListener = null;
  }
}

  private resetEditorState(): void {
    this.isBold = false;
    this.isItalic = false;
    this.isList = false;
    this.showEmojiPicker = false;
    this.replyingTo = null;
  }

  private loadTicketDiscussion(): void {
    if (!this.ticket?.id) return;

    const ticketId = this.ticket.id;
    
    // Récupérer les données existantes ou créer nouvelles données par défaut
    if (DiscussionModalComponent.ticketDiscussions.has(ticketId)) {
      const data = DiscussionModalComponent.ticketDiscussions.get(ticketId)!;
      this.messages = [...data.messages];
      this.customMessages = [...data.customMessages];
      this.isMainMessageFavorite = data.isMainMessageFavorite;
      
      // IMPORTANT : Synchroniser avec l'état du ticket dans la table
      // Si le ticket a une propriété isPinned, l'utiliser en priorité
      if (this.ticket.isPinned !== undefined) {
        this.isTicketPinned = this.ticket.isPinned;
        // Mettre à jour les données stockées pour qu'elles correspondent
        data.isTicketPinned = this.ticket.isPinned;
        DiscussionModalComponent.ticketDiscussions.set(ticketId, data);
      } else {
        // Sinon utiliser l'état du modal
        this.isTicketPinned = data.isTicketPinned;
      }
    } else {
      // Initialiser avec les données par défaut pour un nouveau ticket
      this.initializeDefaultData();
      
      // Si le ticket a une propriété isPinned, l'utiliser
      if (this.ticket.isPinned !== undefined) {
        this.isTicketPinned = this.ticket.isPinned;
      }
      
      this.saveTicketDiscussion();
    }
    
    console.log(`Modal chargé pour ticket ${ticketId}: épinglé=${this.isTicketPinned}`);
  }

  private initializeDefaultData(): void {
    this.messages = [
      { liked: false, disliked: false, isFavorite: false }, 
      { liked: true, disliked: false, isFavorite: false }
    ];
    this.customMessages = [];
    this.isMainMessageFavorite = false;
    this.isTicketPinned = false;
  }

  private saveTicketDiscussion(): void {
    if (!this.ticket?.id) return;

    const ticketId = this.ticket.id;
    const data: TicketDiscussionData = {
      messages: [...this.messages],
      customMessages: [...this.customMessages],
      isMainMessageFavorite: this.isMainMessageFavorite,
      isTicketPinned: this.isTicketPinned
    };

    DiscussionModalComponent.ticketDiscussions.set(ticketId, data);
  }

  getTicketTitle(): string {
  return this.ticket?.title || 'Ticket title';
}

  getTicketDescription(): string {
  return this.ticket?.issue || 'Problem description not specified';
}

// ✅ NOUVELLE MÉTHODE : Vérifier s'il y a une vraie réponse du support
hasRealResponse(): boolean {
  // Vérifier s'il y a une vraie réponse d'un technicien/admin
  // Pour l'instant, nous pouvons considérer qu'il y a une réponse si le ticket a été assigné
  // ou si son statut a changé de "New"
  return this.ticket?.assignedTo && this.ticket?.assignedTo !== '' && this.ticket?.status !== 'New';
}

  getResponseMessage(): string {
  // Si il n'y a pas encore de vraie réponse, ne pas afficher de message générique
  if (!this.hasRealResponse()) {
    return 'No response from support yet.';
  }
  
  // Messages génériques basés sur le statut réel du ticket
  switch (this.ticket?.status) {
    case 'In Progress':
      return `The ticket is currently being processed by ${this.ticket?.assignedTo || 'the support team'}.`;
    case 'Closed':
      return `The ticket has been resolved and closed by ${this.ticket?.assignedTo || 'the support team'}.`;
    default:
      return `The ticket is assigned to ${this.ticket?.assignedTo} and will be processed soon.`;
  }
}


  getResponder(): string {
    return this.ticket?.assignedTo || 'Support Team';
  }

  hasResponse(): boolean {
  return this.hasRealResponse();
}


// ✅ NOUVELLE MÉTHODE : Message initial du ticket (le problème décrit par l'user)
getInitialTicketMessage(): string {
  return this.ticket?.issue || 'No description of the problem provided.';
}

// ✅ NOUVELLE MÉTHODE : Informations sur l'auteur du ticket
getTicketAuthor(): string {
  return this.ticket?.fullName || 'Unknown user';
}

// ✅ NOUVELLE MÉTHODE : Date de création formatée
getCreationDate(): string {
  if (!this.ticket?.createdAt) return '';
  
  const date = this.ticket.createdAt.toDate ? this.ticket.createdAt.toDate() : new Date(this.ticket.createdAt);
  return date.toLocaleString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}


  getMessageTime(baseDate: Date, minutesOffset: number): string {
    if (!baseDate) return '09:12';
    
    const messageDate = new Date(baseDate);
    messageDate.setMinutes(messageDate.getMinutes() + minutesOffset);
    
    return messageDate.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  }

  getPriorityClass(priority: string): string {
    switch (priority) {
      case 'High':
        return 'px-2 py-1 bg-red-50 rounded-full text-[#CA3214] text-xs inline-flex items-center';
      case 'Medium':
        return 'px-2 py-1 bg-yellow-50 rounded-full text-[#946800] text-xs inline-flex items-center';
      case 'Low':
        return 'px-2 py-1 bg-teal-50 rounded-full text-teal-600 text-xs inline-flex items-center';
      default:
        return 'px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs inline-flex items-center';
    }
  }

  getPriorityDotClass(priority: string): string {
    switch (priority) {
      case 'High':
        return 'w-2 h-2 bg-red-500 rounded-full mr-1';
      case 'Medium':
        return 'w-2 h-2 bg-yellow-500 rounded-full mr-1';
      case 'Low':
        return 'w-2 h-2 bg-teal-500 rounded-full mr-1';
      default:
        return 'w-2 h-2 bg-gray-500 rounded-full mr-1';
    }
  }

  // Nouvelles méthodes pour les fonctionnalités ajoutées

  toggleBold(): void {
    this.isBold = !this.isBold;
    const textarea = document.querySelector('textarea') as HTMLTextAreaElement;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selectedText = this.message.substring(start, end);
      
      if (selectedText) {
        const boldText = this.isBold ? `**${selectedText}**` : selectedText.replace(/\*\*(.*?)\*\*/g, '$1');
        this.message = this.message.substring(0, start) + boldText + this.message.substring(end);
      }
    }
  }

  toggleItalic(): void {
    this.isItalic = !this.isItalic;
    const textarea = document.querySelector('textarea') as HTMLTextAreaElement;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selectedText = this.message.substring(start, end);
      
      if (selectedText) {
        const italicText = this.isItalic ? `*${selectedText}*` : selectedText.replace(/\*(.*?)\*/g, '$1');
        this.message = this.message.substring(0, start) + italicText + this.message.substring(end);
      }
    }
  }

  toggleList(): void {
    this.isList = !this.isList;
    const textarea = document.querySelector('textarea') as HTMLTextAreaElement;
    if (textarea) {
      const cursorPosition = textarea.selectionStart;
      const beforeCursor = this.message.substring(0, cursorPosition);
      const afterCursor = this.message.substring(cursorPosition);
      
      const listItem = this.isList ? '\n• ' : '';
      this.message = beforeCursor + listItem + afterCursor;
      
      // Repositionner le curseur
      setTimeout(() => {
        textarea.setSelectionRange(cursorPosition + listItem.length, cursorPosition + listItem.length);
      }, 0);
    }
  }

  toggleEmojiPicker(): void {
    this.showEmojiPicker = !this.showEmojiPicker;
  }

  addEmoji(emoji?: string): void {
    const emojiToAdd = emoji || '😊';
    this.message += emojiToAdd;
    this.showEmojiPicker = false;
  }

  // Fonctions de réponse
  replyToMessage(messageType: 'main' | 'response' | number | string): void {
    let replyText = '';
    
    if (messageType === 'main') {
      replyText = `Reply to: "${this.getTicketTitle()}" - `;
      this.replyingTo = 'main';
    } else if (messageType === 'response') {
      replyText = `Reply to the answer of ${this.getResponder()} - `;
      this.replyingTo = 'response';
    } else if (typeof messageType === 'number') {
      replyText = `Reply to: "${this.customMessages[messageType].content.substring(0, 30)}..." - `;
      this.replyingTo = `custom-${messageType}`;
    }else if (typeof messageType === 'string') {
    // NOUVELLE CONDITION pour gérer les strings comme 'firebase-0', 'firebase-1', etc.
    const index = messageType.startsWith('firebase-') ? 
      parseInt(messageType.replace('firebase-', '')) : 
      parseInt(messageType);
    
    if (!isNaN(index) && this.customMessages[index]) {
      replyText = `Reply to: "${this.customMessages[index].content.substring(0, 30)}..." - `;
      this.replyingTo = `custom-${index}`;
    }
  }
    
    this.message = replyText + this.message;
    
    // Focus sur le textarea
    const textarea = document.querySelector('textarea') as HTMLTextAreaElement;
    if (textarea) {
      textarea.focus();
      textarea.setSelectionRange(replyText.length, replyText.length);
    }
  }

  clearReply(): void {
    this.replyingTo = null;
    // Nettoyer le message si il commence par "Répondre à:"
    if (this.message.startsWith('Reply to:')) {
      const dashIndex = this.message.indexOf(' - ');
      if (dashIndex !== -1) {
        this.message = this.message.substring(dashIndex + 3);
      }
    }
  }

  // Fonction d'épinglage du ticket avec gestion de la limite - VERSION AMÉLIORÉE
toggleTicketPin(): void {
  const newPinnedState = !this.isTicketPinned;
  
  if (newPinnedState) {
    // Utiliser le comptage depuis le composant parent (plus fiable)
    // Émettre d'abord l'événement pour vérifier la limite
    this.ticketPinToggled.emit({
      ticketId: this.ticket.id,
      isPinned: newPinnedState
    });
    return; // Laisser le parent gérer la vérification et la mise à jour
  }
  
  // Pour désépingler, pas de vérification nécessaire
  this.isTicketPinned = newPinnedState;
  this.saveTicketDiscussion();
  
  // Mettre à jour l'état du ticket objet (si disponible)
  if (this.ticket) {
    this.ticket.isPinned = newPinnedState;
  }
  
  // Émettre l'événement pour informer le composant parent
  this.ticketPinToggled.emit({
    ticketId: this.ticket.id,
    isPinned: this.isTicketPinned
  });
  
  console.log(`Ticket ${this.ticket.id} ${this.isTicketPinned ? 'épinglé' : 'désépinglé'} depuis le modal`);
}

  // Fonctions existantes mises à jour
  toggleLike(messageIndex: number): void {
    if (!this.messages[messageIndex]) {
      this.messages[messageIndex] = {};
    }
    this.messages[messageIndex].liked = !this.messages[messageIndex].liked;
    if (this.messages[messageIndex].liked) {
      this.messages[messageIndex].disliked = false;
    }
    this.saveTicketDiscussion();
  }

  toggleDislike(messageIndex: number): void {
    if (!this.messages[messageIndex]) {
      this.messages[messageIndex] = {};
    }
    this.messages[messageIndex].disliked = !this.messages[messageIndex].disliked;
    if (this.messages[messageIndex].disliked) {
      this.messages[messageIndex].liked = false;
    }
    this.saveTicketDiscussion();
  }

  toggleCustomLike(messageIndex: number): void {
    this.customMessages[messageIndex].liked = !this.customMessages[messageIndex].liked;
    if (this.customMessages[messageIndex].liked) {
      this.customMessages[messageIndex].disliked = false;
    }
    this.saveTicketDiscussion();
  }

  toggleCustomDislike(messageIndex: number): void {
    this.customMessages[messageIndex].disliked = !this.customMessages[messageIndex].disliked;
    if (this.customMessages[messageIndex].disliked) {
      this.customMessages[messageIndex].liked = false;
    }
    this.saveTicketDiscussion();
  }

  // Méthode pour formater le texte markdown en HTML
  formatMessageContent(content: string): string {
    if (!content) return content;
    
    // Remplacer **texte** par <strong>texte</strong>
    content = content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Remplacer *texte* par <em>texte</em> (mais pas si déjà dans **texte**)
    content = content.replace(/(?<!\*)\*([^*]+?)\*(?!\*)/g, '<em>$1</em>');
    
    // Remplacer les listes • par des puces HTML
    content = content.replace(/• (.+)/g, '• $1');
    
    return content;
  }

async sendMessage(): Promise<void> {
  if (!this.message.trim()) {
    console.log('❌ Message vide, envoi annulé');
    return;
  }

  if (!this.ticket?.id) {
    console.log('❌ Pas de ticket ID, envoi annulé');
    return;
  }

  if (!this.currentUser) {
    console.log('❌ Utilisateur non connecté, envoi annulé');
    return;
  }

  try {
    console.log('📤 DÉBUT ENVOI MESSAGE');
    console.log('Utilisateur:', this.currentUser.email, 'Role:', this.userRole);
    console.log('Ticket ID:', this.ticket.id);
    console.log('Contenu:', this.message.trim());

    // Préparer les données du message
    const messageData = {
      content: this.message.trim(),
      sender: `${this.currentUser.firstName || ''} ${this.currentUser.lastName || ''}`.trim() || this.currentUser.email,
      senderRole: this.userRole,
      senderEmail: this.currentUser.email,
      senderUid: this.currentUser.uid,
      ticketId: this.ticket.id,
      timestamp: serverTimestamp(),
      replyTo: this.replyingTo || null
    };

    console.log('📋 Données du message:', messageData);

    // Utiliser getFirestore() pour obtenir l'instance Firestore
    const firestore = this.firebaseTicketService.getFirestore();
    
    // Sauvegarder le message
    const messageRef = await addDoc(
      collection(firestore, 'ticketMessages'), 
      messageData
    );

    console.log('✅ Message sauvegardé avec ID:', messageRef.id);

    // Réinitialiser l'interface
    this.message = '';
    this.replyingTo = null;
    this.showEmojiPicker = false;
    this.resetEditorState();

    console.log('📤 FIN ENVOI MESSAGE - Succès');

  } catch (error) {
    console.error('❌ ERREUR COMPLÈTE envoi message:', error);
    
    // Diagnostic détaillé
    if (error instanceof Error) {
      console.error('Type d\'erreur:', error.constructor.name);
      console.error('Message d\'erreur:', error.message);
      console.error('Stack trace:', error.stack);
      
      if (error.message.includes('permission-denied')) {
        console.error('🚫 PROBLÈME: Permissions Firebase insuffisantes');
        console.error('Vérifiez vos règles Firestore pour ticketMessages');
        alert('Erreur de permissions Firebase. Vérifiez vos droits.');
      } else if (error.message.includes('unauthenticated')) {
        console.error('🔐 PROBLÈME: Utilisateur non authentifié Firebase');
        alert('Problème d\'authentification Firebase.');
      } else {
        console.error('🔥 ERREUR FIREBASE GÉNÉRIQUE');
        alert(`Erreur Firebase: ${error.message}`);
      }
    } else {
      console.error('🔥 ERREUR INCONNUE:', typeof error, error);
    }
  }
}


private async debugFirebaseConnection(): Promise<void> {
  try {
    const firestore = this.firebaseTicketService.getFirestore();
    console.log('🔥 Firestore instance:', firestore);
    
    // Test de lecture simple
    const testQuery = query(collection(firestore, 'ticketMessages'), where('ticketId', '==', 'test'));
    const snapshot = await getDocs(testQuery);
    console.log('🧪 Test query réussi, docs:', snapshot.docs.length);
    
  } catch (error) {
    console.error('🔥 Erreur diagnostic Firebase:', error);
  }
}

// ✅ OnDestroy pour nettoyer
ngOnDestroy(): void {
  this.cleanupMessagesListener();
}



// ✅ NOUVELLE MÉTHODE : Charger les messages depuis Firebase
private async loadMessagesFromFirebase(): Promise<void> {
  if (!this.ticket?.id) {
    console.log('❌ Pas de ticket ID pour charger les messages');
    return;
  }

  // Nettoyer l'ancien listener
  this.cleanupMessagesListener();

  try {
    console.log('🔄 Chargement messages pour ticket:', this.ticket.id);
    
    // Utiliser getFirestore() du service
    const firestore = this.firebaseTicketService.getFirestore();
    
    const messagesQuery = query(
      collection(firestore, 'ticketMessages'),
      where('ticketId', '==', this.ticket.id),
      orderBy('timestamp', 'asc')
    );

    // ✅ Listener en temps réel avec gestion d'erreur améliorée
    this.messagesListener = onSnapshot(messagesQuery, 
      (snapshot) => {
        console.log('📨 Messages snapshot reçu:', snapshot.docs.length);
        
        const messages: FirebaseMessage[] = [];
        
        snapshot.forEach((doc) => {
          const data = doc.data();
          console.log('💬 Message data:', data);
          
          messages.push({
            id: doc.id,
            content: data['content'] || '',
            sender: data['sender'] || 'Utilisateur inconnu',
            senderRole: data['senderRole'] || 'user',
            senderEmail: data['senderEmail'] || '',
            senderUid: data['senderUid'] || '',
            ticketId: data['ticketId'] || '',
            timestamp: data['timestamp'],
            replyTo: data['replyTo'] || undefined
          });
        });

        // ✅ CORRECTION: Stocker les messages Firebase séparément
        this.firebaseMessages = messages;
        console.log(`✅ ${messages.length} messages Firebase chargés pour ticket ${this.ticket.id}`);
        
        // Convertir en format CustomMessage pour l'affichage
        this.customMessages = messages.map(msg => ({
          content: msg.content,
          sender: msg.sender,
          time: this.formatTimestamp(msg.timestamp),
          liked: false,
          disliked: false,
          isFavorite: false,
          replyTo: msg.replyTo
        }));
        
        this.saveTicketDiscussion();
      }, 
      (error) => {
        console.error('❌ Erreur listener messages:', error);
        console.error('Détails de l\'erreur:', {
          code: error.code,
          message: error.message,
          stack: error.stack
        });
      }
    );

  } catch (error) {
    console.error('❌ Erreur setup listener messages:', error);
  }
}

// ✅ NOUVELLE MÉTHODE : Formatage du timestamp
public formatTimestamp(timestamp: any): string {
  if (!timestamp) {
    return 'Now';
  }
  
  let date: Date;
  
  if (timestamp.toDate) {
    date = timestamp.toDate();
  } else if (timestamp.seconds) {
    date = new Date(timestamp.seconds * 1000);
  } else {
    date = new Date(timestamp);
  }
  
  const now = new Date();
  const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
  
  if (diffInMinutes < 1) return 'Right now';
  if (diffInMinutes < 60) return `${diffInMinutes}min`;
  if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h`;
  
  // Pour les messages plus anciens, afficher la date complète
  return date.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}


  toggleMainFavorite(): void {
    this.isMainMessageFavorite = !this.isMainMessageFavorite;
    this.saveTicketDiscussion();
  }

  toggleMessageFavorite(messageIndex: number): void {
    if (this.messages[messageIndex]) {
      this.messages[messageIndex].isFavorite = !this.messages[messageIndex].isFavorite;
      this.saveTicketDiscussion();
    }
  }

  toggleCustomFavorite(messageIndex: number): void {
    this.customMessages[messageIndex].isFavorite = !this.customMessages[messageIndex].isFavorite;
    this.saveTicketDiscussion();
  }

  attachFile(): void {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = 'image/*,application/pdf,.doc,.docx,.txt';
    
    input.onchange = (event: any) => {
      const files = event.target.files;
      if (files && files.length > 0) {
        for (let i = 0; i < files.length; i++) {
          console.log('Fichier sélectionné:', files[i].name);
          // Ici vous pouvez traiter le fichier
          this.message += `\n[Fichier attaché: ${files[i].name}]`;
        }
      }
    };
    
    input.click();
  }

  // Fonction pour fermer le sélecteur d'emoji quand on clique ailleurs
  closeEmojiPicker(): void {
    this.showEmojiPicker = false;
  }

  // Méthodes statiques utilitaires - VERSION AMÉLIORÉE
  static clearTicketDiscussion(ticketId: string): void {
    DiscussionModalComponent.ticketDiscussions.delete(ticketId);
  }

  static getAllDiscussions(): Map<string, TicketDiscussionData> {
    return new Map(DiscussionModalComponent.ticketDiscussions);
  }

  // Méthode pour vérifier si un ticket est épinglé (utilisable par d'autres composants)
  static isTicketPinned(ticketId: string): boolean {
    const data = DiscussionModalComponent.ticketDiscussions.get(ticketId);
    return data?.isTicketPinned || false;
  }

  // Méthode pour épingler/désépingler un ticket depuis l'extérieur - VERSION AMÉLIORÉE
  static setTicketPinned(ticketId: string, isPinned: boolean): void {
    let data = DiscussionModalComponent.ticketDiscussions.get(ticketId);
    
    if (data) {
      // Mettre à jour les données existantes
      data.isTicketPinned = isPinned;
      DiscussionModalComponent.ticketDiscussions.set(ticketId, data);
    } else {
      // Créer une nouvelle entrée si elle n'existe pas
      const newData: TicketDiscussionData = {
        messages: [
          { liked: false, disliked: false, isFavorite: false }, 
          { liked: true, disliked: false, isFavorite: false }
        ],
        customMessages: [],
        isMainMessageFavorite: false,
        isTicketPinned: isPinned
      };
      DiscussionModalComponent.ticketDiscussions.set(ticketId, newData);
    }
    
    console.log(`État d'épinglage mis à jour pour ticket ${ticketId}: ${isPinned}`);
  }

  // Méthode pour forcer la synchronisation
  static syncTicketPinnedState(ticketId: string, isPinned: boolean): void {
    // Cette méthode force la synchronisation sans vérification
    const data = DiscussionModalComponent.ticketDiscussions.get(ticketId);
    if (data) {
      data.isTicketPinned = isPinned;
      DiscussionModalComponent.ticketDiscussions.set(ticketId, data);
      console.log(`Synchronisation forcée pour ticket ${ticketId}: ${isPinned}`);
    }
  }

  // Méthode pour obtenir le nombre total de tickets épinglés (statique)
  static getPinnedTicketsCount(): number {
    let count = 0;
    for (const [, data] of DiscussionModalComponent.ticketDiscussions.entries()) {
      if (data.isTicketPinned) {
        count++;
      }
    }
    return count;
  }


  // ✅ DIAGNOSTIC: Méthode de test pour vérifier les permissions
async testFirebasePermissions(): Promise<void> {
  try {
    console.log('🧪 TEST PERMISSIONS FIREBASE');
    console.log('User:', this.currentUser);
    console.log('UID:', this.currentUser?.uid);
    console.log('Email:', this.currentUser?.email);
    console.log('Role:', this.userRole);
    
    const firestore = this.firebaseTicketService.getFirestore();
    const testData = {
      content: 'Test message',
      sender: 'Test User',
      senderRole: this.userRole,
      senderEmail: this.currentUser?.email,
      senderUid: this.currentUser?.uid,
      ticketId: this.ticket?.id,
      timestamp: serverTimestamp()
    };
    
    console.log('🧪 Données de test:', testData);
    
    // Test d'écriture
    const testRef = await addDoc(collection(firestore, 'ticketMessages'), testData);
    console.log('✅ Test écriture réussi, ID:', testRef.id);
    
    // Test de lecture
    const testDoc = await getDoc(testRef);
    console.log('✅ Test lecture réussi, data:', testDoc.data());
    
    // Nettoyer le test
    await deleteDoc(testRef);
    console.log('✅ Test nettoyé');
    
  } catch (error) {
    console.error('❌ ÉCHEC TEST PERMISSIONS:', error);
  }
}
}