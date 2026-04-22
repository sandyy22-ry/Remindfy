import { AfterViewInit, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { ReminderNotificationService } from '../services/reminder-notification.service';
import { ReminderItem, ReminderStoreService } from '../services/reminder-store.service';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false,
})
export class HomePage implements OnInit, AfterViewInit {
  @ViewChild('composerSection') composerSection?: ElementRef<HTMLElement>;
  @ViewChild('reminderTitleInput') reminderTitleInput?: ElementRef<HTMLInputElement>;

  reminders: ReminderItem[] = [];

  reminderForm = this.createEmptyForm();
  showComposer = false;
  todayKey = this.toDateKey(new Date());

  totalCount = 0;
  todayCount = 0;
  scheduledCount = 0;
  flaggedCount = 0;
  completedCount = 0;

  constructor(
    private readonly reminderStore: ReminderStoreService,
    private readonly reminderNotification: ReminderNotificationService,
  ) {}

  ngOnInit(): void {
    this.todayKey = this.toDateKey(new Date());
    this.reminders = this.reminderStore.getAll();
    this.refreshDashboard();
    this.syncNotifications();
  }

  ngAfterViewInit(): void {
    this.focusComposerTitle();
  }

  ionViewWillEnter(): void {
    this.todayKey = this.toDateKey(new Date());
    this.reminders = this.reminderStore.getAll();
    this.refreshDashboard();
    this.syncNotifications();
  }

  toggleComposer(): void {
    this.showComposer = !this.showComposer;

    if (this.showComposer) {
      window.setTimeout(() => {
        this.composerSection?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
        this.focusComposerTitle();
      }, 0);
    }
  }

  openComposer(): void {
    if (!this.showComposer) {
      this.showComposer = true;
    }

    window.setTimeout(() => {
      this.composerSection?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      this.focusComposerTitle();
    }, 0);
  }

  async addReminder(): Promise<void> {
    const title = this.reminderForm.title.trim();

    if (!title || !this.reminderForm.time) {
      return;
    }

    this.reminders = this.reminderStore.addReminder(this.reminders, {
      title,
      time: this.reminderForm.time,
      category: this.reminderForm.category,
      notes: this.reminderForm.notes,
      photoDataUrl: this.reminderForm.photoDataUrl,
      flagged: false,
      repeatDaily: this.reminderForm.repeatDaily,
    });
    this.reminderForm = this.createEmptyForm();
    this.showComposer = false;

    const saved = await this.persistRemindersAsync();

    if (!saved) {
      return;
    }

    this.refreshDashboard();
    this.syncNotifications();
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      this.reminderForm.photoDataUrl = null;
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      this.reminderForm.photoDataUrl = typeof reader.result === 'string' ? reader.result : null;
    };
    reader.readAsDataURL(file);
  }

  clearSelectedPhoto(fileInput: HTMLInputElement): void {
    this.reminderForm.photoDataUrl = null;
    fileInput.value = '';
  }

  async triggerTestNotification(): Promise<void> {
    try {
      const scheduled = await this.reminderNotification.sendDebugNotification(10);

      if (!scheduled) {
        window.alert('Izin notifikasi belum aktif. Izinkan notifikasi untuk SandyApp di pengaturan aplikasi.');
        return;
      }

      window.alert('Notifikasi tes dijadwalkan 10 detik dari sekarang.');
    } catch (error) {
      console.error('Gagal menjadwalkan notifikasi tes', error);
      window.alert('Gagal menjadwalkan notifikasi tes. Coba lagi setelah aplikasi dibuka ulang.');
    }
  }

  private refreshDashboard(): void {
    const sortedReminders = [...this.reminders].sort((left, right) => left.time.localeCompare(right.time));
    const currentTime = this.currentTimeKey();

    this.totalCount = sortedReminders.length;
    this.completedCount = sortedReminders.filter((item) => this.reminderStore.isDone(item, this.todayKey)).length;
    this.todayCount = sortedReminders.filter((item) => !this.reminderStore.isDone(item, this.todayKey)).length;
    this.scheduledCount = sortedReminders.filter(
      (item) => !this.reminderStore.isDone(item, this.todayKey) && item.time >= currentTime,
    ).length;
    this.flaggedCount = sortedReminders.filter((item) => item.flagged).length;
  }

  private createEmptyForm(): {
    title: string;
    time: string;
    category: string;
    notes: string;
    photoDataUrl: string | null;
    repeatDaily: boolean;
  } {
    return {
      title: '',
      time: '08:00',
      category: '',
      notes: '',
      photoDataUrl: null,
      repeatDaily: true,
    };
  }

  private currentTimeKey(): string {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');

    return `${hours}:${minutes}`;
  }

  private focusComposerTitle(): void {
    if (!this.showComposer) {
      return;
    }

    window.setTimeout(() => {
      this.reminderTitleInput?.nativeElement.focus();
    }, 50);
  }

  private syncNotifications(): void {
    void this.reminderNotification.syncReminders(this.reminders, this.todayKey).catch((error: unknown) => {
      console.error('Gagal sinkron notifikasi pengingat', error);
    });
  }

  private async persistRemindersAsync(): Promise<boolean> {
    return new Promise((resolve) => {
      try {
        this.reminderStore.saveAll(this.reminders);
        resolve(true);
      } catch (error) {
        console.error('Gagal menyimpan pengingat', error);
        window.alert('Penyimpanan gagal. Kemungkinan storage penuh. Hapus beberapa kegiatan dengan foto besar lalu coba lagi.');
        resolve(false);
      }
    });
  }

  private toDateKey(date: Date): string {
    return this.reminderStore.getTodayKey(date);
  }

}
