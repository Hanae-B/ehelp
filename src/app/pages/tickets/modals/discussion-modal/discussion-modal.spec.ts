import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DiscussionModal } from './discussion-modal';

describe('DiscussionModal', () => {
  let component: DiscussionModal;
  let fixture: ComponentFixture<DiscussionModal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DiscussionModal]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DiscussionModal);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
