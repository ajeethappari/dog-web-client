import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, ElementRef, inject, OnDestroy, OnInit, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, retry, Subscription, throwError, timer } from 'rxjs';
import { Dog, DogApi } from '../services/dog-api';

@Component({
  selector: 'app-root',
  imports: [FormsModule],
  templateUrl: './app.html',
})
export class App implements OnInit, OnDestroy {
  private readonly api = inject(DogApi);
  private readonly editorDialog = viewChild.required<ElementRef<HTMLDialogElement>>('editorDialog');
  private readonly nameField = viewChild.required<ElementRef<HTMLInputElement>>('nameField');
  private readonly deleteDialog = viewChild.required<ElementRef<HTMLDialogElement>>('deleteDialog');

  private listRequest?: Subscription;
  private searchTimer?: ReturnType<typeof setTimeout>;

  readonly dogs = signal<Dog[]>([]);
  readonly search = signal('');
  readonly pageSize = 10;
  readonly page = signal(1);
  readonly total = signal(0);
  readonly rangeStart = computed(() => this.dogs().length ? this.pageOffset() + 1 : 0);
  readonly rangeEnd = computed(() => this.dogs().length ? this.pageOffset() + this.dogs().length : 0);
  private readonly pageOffset = computed(() => (this.page() - 1) * this.pageSize);
  readonly editing = signal<Dog | null>(null);
  readonly deleting = signal<Dog | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly removing = signal(false);
  readonly loadError = signal('');
  readonly formError = signal('');
  readonly deleteError = signal('');
  readonly notice = signal('');
  name = '';
  subBreeds = '';

  ngOnInit() {
    this.load();
  }

  ngOnDestroy() {
    clearTimeout(this.searchTimer);
    this.listRequest?.unsubscribe();
  }

  changeSearch(value: string) {
    this.search.set(value);
    this.load(1, true);
  }

  load(page = this.page(), waitForTyping = false) {
    clearTimeout(this.searchTimer);
    this.listRequest?.unsubscribe();
    this.page.set(page);
    this.loading.set(true);
    this.loadError.set('');

    if (waitForTyping) {
      this.searchTimer = setTimeout(() => this.fetchDogs(page), 250);
    } else {
      this.fetchDogs(page);
    }
  }

  private fetchDogs(page: number) {
    const search = this.search().trim();
    const request = this.api.list(page, this.pageSize, search).pipe(
      retry({
        count: 15,
        delay: (error: HttpErrorResponse) => {
          // The API may still be starting when the frontend opens.
          if ([0, 502, 503, 504].includes(error.status)) {
            return timer(2000);
          }
          return throwError(() => error);
        },
      }),
    );
    this.listRequest = request.subscribe({
      next: response => {
        const { items, total } = response ?? {};
        if (!Array.isArray(items) || typeof total !== 'number' || !Number.isFinite(total)) {
          this.loadError.set('The backend must support paginated dog results.');
          this.loading.set(false);
          return;
        }

        // Deleting the final dog on a page can leave that page out of range.
        const lastPage = Math.max(1, Math.ceil(total / this.pageSize));
        if (page > lastPage) {
          this.load(lastPage);
          return;
        }

        this.dogs.set(items.map(dog => ({ ...dog, subBreeds: dog.subBreeds ?? [] })));
        this.total.set(total);
        this.loading.set(false);
      },
      error: error => {
        this.loadError.set(this.message(error, 'We couldn’t load the dog list. Select Retry to try again.'));
        this.loading.set(false);
      },
    });
  }

  startEdit(dog?: Dog) {
    this.editing.set(dog ?? null);
    this.name = dog?.name ?? '';
    this.subBreeds = dog?.subBreeds.join(', ') ?? '';
    this.formError.set('');
    this.editorDialog().nativeElement.showModal();
  }

  async save() {
    if (this.saving() || this.removing()) return;
    this.formError.set('');
    this.notice.set('');
    const name = this.name.trim();
    if (!name) {
      this.formError.set('Enter a dog name.');
      this.nameField().nativeElement.focus();
      return;
    }
    const input = {
      name,
      subBreeds: this.subBreeds.split(',').map(value => value.trim()).filter(Boolean),
    };
    const current = this.editing();
    this.saving.set(true);
    try {
      const dog = await firstValueFrom(
        current ? this.api.update(current.name, input) : this.api.create(input),
      );
      this.editorDialog().nativeElement.close();
      this.notice.set(current ? `Updated ${dog.name}.` : `Added ${dog.name}.`);
      this.load();
    } catch (error) {
      this.formError.set(this.message(error, 'Could not save this dog. Try again.'));
    } finally {
      this.saving.set(false);
    }
  }

  confirmDelete(dog: Dog) {
    this.deleting.set(dog);
    this.deleteError.set('');
    this.deleteDialog().nativeElement.showModal();
  }

  closeDelete() {
    this.deleting.set(null);
    this.deleteError.set('');
  }

  async remove() {
    const dog = this.deleting();
    if (!dog || this.removing()) return;
    this.removing.set(true);
    this.deleteError.set('');
    this.notice.set('');
    try {
      await firstValueFrom(this.api.delete(dog.name));
      this.deleteDialog().nativeElement.close();
      this.notice.set(`Deleted ${dog.name}.`);
      this.load();
    } catch (error) {
      this.deleteError.set(this.message(error, 'Could not delete this dog. Try again.'));
    } finally {
      this.removing.set(false);
    }
  }

  private message(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.error?.message;
      if (typeof message === 'string') return message;
    }
    return fallback;
  }
}
