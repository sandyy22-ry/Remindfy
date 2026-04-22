import { Component, OnInit } from '@angular/core';
import { ReminderNotificationService } from '../services/reminder-notification.service';
import { ReminderItem, ReminderStoreService } from '../services/reminder-store.service';

@Component({
  selector: 'app-selesai',
  templateUrl: './selesai.page.html',
  styleUrls: ['./selesai.page.scss'],
  standalone: false,
})
export class SelesaiPage implements OnInit {
  reminders: ReminderItem[] = [];
  completedReminders: ReminderItem[] = [];
  todayKey = this.reminderStore.getTodayKey(new Date());

  constructor(
    private readonly reminderStore: ReminderStoreService,
    private readonly reminderNotification: ReminderNotificationService,
  ) {}

  get completedCount(): number {
    return this.completedReminders.length;
  }

  ngOnInit(): void {
    this.reminders = this.reminderStore.getAll();
    this.refreshCompleted();
  }

  ionViewWillEnter(): void {
    this.reminders = this.reminderStore.getAll();
    this.refreshCompleted();
  }

  clearCompleted(): void {
    this.reminders = this.reminders.filter((item) => !this.isReminderDone(item));
    this.reminderStore.saveAll(this.reminders);
    this.refreshCompleted();
    this.syncNotifications();
  }

  removeCompletedReminder(reminderId: number): void {
    this.reminders = this.reminderStore.removeReminder(this.reminders, reminderId);
    this.reminderStore.saveAll(this.reminders);
    this.refreshCompleted();
    this.syncNotifications();
  }

  onCompletedPhotoSelected(reminderId: number, event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const photoDataUrl = typeof reader.result === 'string' ? reader.result : null;
      this.updateReminderPhoto(reminderId, photoDataUrl);
      input.value = '';
    };
    reader.readAsDataURL(file);
  }

  clearCompletedPhoto(reminderId: number): void {
    this.updateReminderPhoto(reminderId, null);
  }

  private refreshCompleted(): void {
    this.completedReminders = this.reminders.filter((item) => this.isReminderDone(item));
  }

  private updateReminderPhoto(reminderId: number, photoDataUrl: string | null): void {
    this.reminders = this.reminders.map((item) => {
      if (item.id !== reminderId) {
        return item;
      }

      return {
        ...item,
        photoDataUrl,
      };
    });

    this.reminderStore.saveAll(this.reminders);
    this.refreshCompleted();
  }

  private isReminderDone(reminder: ReminderItem): boolean {
    return this.reminderStore.isDone(reminder, this.todayKey);
  }

  private syncNotifications(): void {
    void this.reminderNotification.syncReminders(this.reminders, this.todayKey).catch((error: unknown) => {
      console.error('Gagal sinkron notifikasi pengingat selesai', error);
    });
  }
}
