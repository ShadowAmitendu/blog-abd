import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-toasts',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="fixed bottom-5 right-5 z-1000 flex flex-col gap-3 pointer-events-none">
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="pointer-events-auto min-w-75 max-w-md p-4 rounded-xl border backdrop-blur-xl shadow-2xl animate-[slideIn_0.3s_ease-out] flex items-center justify-between gap-4"
          [ngClass]="{
            'bg-emerald-500/10 border-emerald-500/20 text-emerald-300': toast.type === 'success',
            'bg-red-500/10 border-red-500/20 text-red-300': toast.type === 'error',
            'bg-stone-900/80 border-stone-800 text-stone-200': toast.type === 'info',
          }"
        >
          <div class="flex items-center gap-3">
            @if (toast.type === 'success') {
              <span class="material-symbols-outlined !text-xl text-emerald-400">check</span>
            } @else if (toast.type === 'error') {
              <span class="material-symbols-outlined !text-xl text-red-400">error</span>
            } @else {
              <span class="material-symbols-outlined !text-xl text-stone-400">info</span>
            }
            <span class="text-sm font-medium">{{ toast.message }}</span>
          </div>
          <button
            (click)="toastService.remove(toast.id)"
            class="text-stone-500 hover:text-stone-300 transition-colors"
          >
            <span class="material-symbols-outlined !text-base">close</span>
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      @keyframes slideIn {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
    `,
  ],
})
export class ToastsComponent {
  toastService = inject(ToastService);
}
