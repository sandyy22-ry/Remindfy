import { Component, OnInit } from '@angular/core';
import { ReminderItem, ReminderStoreService } from '../services/reminder-store.service';

@Component({
  selector: 'app-semua',
  templateUrl: './semua.page.html',
  styleUrls: ['./semua.page.scss'],
  standalone: false,
})
export class SemuaPage implements OnInit {
  reminders: ReminderItem[] = [];

  form = {
    title: '',
    notes: '',
    time: '09:00',
  };

  constructor(private readonly reminderStore: ReminderStoreService) {}

  get totalCount(): number {
    return this.reminders.length;
  }

  ngOnInit(): void {
    this.reminders = this.reminderStore.getAll();
  }

  ionViewWillEnter(): void {
    this.reminders = this.reminderStore.getAll();
  }

  async addFromSemua(): Promise<void> {
    this.reminders = this.reminderStore.addReminder(this.reminders, {
      title: this.form.title,
      time: this.form.time,
      category: 'Pengingat',
      notes: this.form.notes,
      repeatDaily: true,
      flagged: false,
    });

    const saved = await this.persistRemindersAsync();
    
    if (!saved) {
      return;
    }

    this.form = {
      title: '',
      notes: '',
      time: '09:00',
    };
  }

  private async persistRemindersAsync(): Promise<boolean> {
    return new Promise((resolve) => {
      try {
        this.reminderStore.saveAll(this.reminders);
        resolve(true);
      } catch (error) {
        console.error('Gagal menyimpan pengingat', error);
        window.alert('Penyimpanan gagal. Kemungkinan storage penuh. Hapus beberapa kegiatan lalu coba lagi.');
        resolve(false);
      }
    });
  }
}
