import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Creationticket } from './creationticket';

describe('Creationticket', () => {
  let component: Creationticket;
  let fixture: ComponentFixture<Creationticket>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Creationticket]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Creationticket);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
