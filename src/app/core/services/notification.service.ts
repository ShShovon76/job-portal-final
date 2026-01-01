import { Injectable } from '@angular/core';
import { ApiService } from './api.service';
import { Notification } from 'src/app/models/notification.model';
import { Observable, Subject } from 'rxjs';
import { Pagination } from 'src/app/models/pagination.model';


export interface UINotification {
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  duration?: number;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {

  private uiSubject = new Subject<UINotification>();

  constructor(private api: ApiService) {}

  /* ================= UI TOASTS ================= */

  getNotificationsUi() {
    return this.uiSubject.asObservable();
  }

  showSuccess(message: string) {
    this.uiSubject.next({ message, type: 'success', duration: 3000 });
  }

  showError(message: string) {
    this.uiSubject.next({ message, type: 'error', duration: 5000 });
  }

  showWarning(message: string) {
    this.uiSubject.next({ message, type: 'warning', duration: 4000 });
  }

  showInfo(message: string) {
    this.uiSubject.next({ message, type: 'info', duration: 3000 });
  }

  /* ================= BACKEND NOTIFICATIONS ================= */

  list(page = 0, size = 10) {
    return this.api.get<any>(
      `/notifications`,
      this.api.buildParams({ page, size })
    );
  }

  unreadCount() {
    return this.api.get<number>(`/notifications/unread-count`);
  }

  markRead(id: number) {
    return this.api.put(`/notifications/${id}/read`, {});
  }

  markAllRead() {
    return this.api.put(`/notifications/read-all`, {});
  }

  delete(id: number) {
    return this.api.delete(`/notifications/${id}`);
  }
}