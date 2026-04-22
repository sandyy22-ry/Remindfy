import { Component, OnInit } from '@angular/core';
import { ReminderItem, ReminderStoreService } from '../services/reminder-store.service';

@Component({
  selector: 'app-hari-ini',
  templateUrl: './hari-ini.page.html',
  styleUrls: ['./hari-ini.page.scss'],
  standalone: false,
})
export class HariIniPage implements OnInit {
  reminders: ReminderItem[] = [];
  private todayKey = this.reminderStore.getTodayKey();

  constructor(private readonly reminderStore: ReminderStoreService) {}

  get completedCount(): number {
    return this.reminders.filter((item) => this.reminderStore.isDone(item, this.todayKey)).length;
  }

  ngOnInit(): void {
    this.loadReminders();
  }

  ionViewWillEnter(): void {
    this.loadReminders();
  }

  async toggleDone(reminderId: number): Promise<void> {
    const allReminders = this.reminderStore.getAll();
    const updated = this.reminderStore.toggleDone(allReminders, reminderId, this.todayKey);
    
    const saved = await this.persistRemindersAsync(updated);
    
    if (!saved) {
      return;
    }
    
    this.loadReminders();
  }

  async removeReminder(reminderId: number): Promise<void> {
    const allReminders = this.reminderStore.getAll();
    const updated = this.reminderStore.removeReminder(allReminders, reminderId);
    
    const saved = await this.persistRemindersAsync(updated);
    
    if (!saved) {
      return;
    }
    
    this.loadReminders();
  }

  private async persistRemindersAsync(reminders: ReminderItem[]): Promise<boolean> {
    return new Promise((resolve) => {
      try {
        this.reminderStore.saveAll(reminders);
        resolve(true);
      } catch (error) {
        console.error('Gagal menyimpan pengingat', error);
        window.alert('Penyimpanan gagal. Kemungkinan storage penuh.');
        resolve(false);
      }
    });
  }

  isDone(reminder: ReminderItem): boolean {
    return this.reminderStore.isDone(reminder, this.todayKey);
  }

  private loadReminders(): void {
    const allReminders = this.reminderStore.getAll();
    this.reminders = allReminders
      .filter((item) => item.repeatDaily || !item.doneDate)
      .sort((left, right) => left.time.localeCompare(right.time));
  }
}
