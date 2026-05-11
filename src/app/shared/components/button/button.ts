import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Reusable styled button component with variant and size system.
 *
 * Supports five visual variants (`primary`, `secondary`, `danger`,
 * `ghost`, `outline`) and three sizes (`sm`, `md`, `lg`).
 * Emits a `btnClick` event on interaction while respecting the
 * `disabled` state.
 *
 * @example
 * ```html
 * <app-button variant="primary" size="lg" (btnClick)="save()">Save</app-button>
 * <app-button variant="danger" [disabled]="true">Delete</app-button>
 * ```
 */
@Component({
  selector: 'app-button',
  imports: [CommonModule],
  templateUrl: './button.html',
})
export class Button {
  /** Visual style variant. */
  @Input() variant: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline' = 'primary';

  /** Dimensional size. */
  @Input() size: 'sm' | 'md' | 'lg' = 'md';

  /** Native button type attribute. */
  @Input() type: 'button' | 'submit' | 'reset' = 'button';

  /** Whether the button is disabled (prevents click events). */
  @Input() disabled = false;

  /** Additional CSS classes appended to the computed class string. */
  @Input() customClass = '';

  /** Emitted when the button is clicked (only if not disabled). */
  @Output() btnClick = new EventEmitter<Event>();

  /** Computes the full Tailwind class string from variant + size + custom. */
  get buttonClasses(): string {
    const base =
      'inline-flex items-center justify-center font-bold tracking-widest uppercase transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed';

    const sizes = {
      sm: 'px-4 py-2 text-xs rounded-md',
      md: 'px-6 py-2.5 text-sm rounded-lg',
      lg: 'px-8 py-3.5 text-base rounded-xl',
    };

    const variants = {
      primary: 'bg-amber-400 text-stone-950 hover:bg-amber-300 shadow-lg shadow-amber-400/10',
      secondary:
        'bg-stone-800 text-stone-200 border border-stone-700 hover:bg-stone-700 hover:border-stone-500',
      danger: 'bg-red-500 text-white hover:bg-red-400 shadow-lg shadow-red-500/10',
      ghost: 'bg-transparent text-stone-400 hover:text-stone-200 hover:bg-stone-800/50',
      outline:
        'bg-transparent border border-stone-700 text-stone-300 hover:text-white hover:border-amber-400',
    };

    return `${base} ${sizes[this.size]} ${variants[this.variant]} ${this.customClass}`;
  }

  handleClick(event: Event) {
    if (!this.disabled) {
      this.btnClick.emit(event);
    }
  }
}
