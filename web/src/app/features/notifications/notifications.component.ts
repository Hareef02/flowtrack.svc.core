import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Notification } from '../../core/models';

@Component({
  selector: 'app-notifications',
  standalone: true,
  templateUrl: './notifications.component.html',
  styleUrl: './notifications.component.css'
})
export class NotificationsComponent {
  @Input({ required: true }) notifications: Notification[] = [];
  @Output() readonly markRead = new EventEmitter<string>();

  isOpen = false;

  get unreadCount() {
    return this.notifications.filter((notification) => !notification.readAt).length;
  }

  toggleOpen() {
    this.isOpen = !this.isOpen;
  }
}
