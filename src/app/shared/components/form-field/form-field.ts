import { Component, Input, forwardRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ControlValueAccessor,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
} from '@angular/forms';

/**
 * Reusable form field component that renders a styled label + input/textarea.
 *
 * Works with Angular's Reactive Forms via `ControlValueAccessor`.
 *
 * Usage:
 * ```html
 * <app-form-field
 *   label="Title"
 *   formControlName="title"
 * ></app-form-field>
 *
 * <app-form-field
 *   label="About Me Text"
 *   type="textarea"
 *   [rows]="8"
 *   fontFamily="Inter, sans-serif"
 *   hint="This is the main block of text on your about page."
 *   formControlName="aboutText"
 * ></app-form-field>
 * ```
 */
@Component({
  selector: 'app-form-field',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './form-field.html',
  styles: `
    :host {
      display: block;
    }
  `,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FormField),
      multi: true,
    },
  ],
})
export class FormField implements ControlValueAccessor {
  /** Label displayed above the input. */
  @Input() label = '';

  /** Input type: 'text' | 'password' | 'email' | 'textarea'. */
  @Input() type: 'text' | 'password' | 'email' | 'textarea' = 'text';

  /** Placeholder text. */
  @Input() placeholder = '';

  /** Number of rows for textarea type. */
  @Input() rows = 3;

  /** Optional hint text shown below the input. */
  @Input() hint = '';

  /** Custom font family override (e.g. 'Inter, sans-serif'). */
  @Input() fontFamily = '';

  /** Additional CSS classes for the input element. */
  @Input() inputClass = '';

  /** Unique identifier for the input element. */
  @Input() fieldId = '';

  // ─── CVA State ────────────────────────────────────────────────

  value = '';
  disabled = false;

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string): void {
    this.value = value ?? '';
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  onInput(event: Event): void {
    const target = event.target as HTMLInputElement | HTMLTextAreaElement;
    this.value = target.value;
    this.onChange(this.value);
  }

  onBlur(): void {
    this.onTouched();
  }
}
