import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-button',
  imports: [CommonModule],
  templateUrl: './button.html'
})
export class Button {
  @Input() variant: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline' = 'primary';
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() type: 'button' | 'submit' | 'reset' = 'button';
  @Input() disabled = false;
  @Input() customClass = '';
  
  @Output() btnClick = new EventEmitter<Event>();

  get buttonClasses(): string {
    const base = 'inline-flex items-center justify-center font-bold tracking-widest uppercase transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed';
    
    const sizes = {
      sm: 'px-4 py-2 text-xs rounded-md',
      md: 'px-6 py-2.5 text-sm rounded-lg',
      lg: 'px-8 py-3.5 text-base rounded-xl',
    };

    const variants = {
      primary: 'bg-amber-400 text-stone-950 hover:bg-amber-300 shadow-lg shadow-amber-400/10',
      secondary: 'bg-stone-800 text-stone-200 border border-stone-700 hover:bg-stone-700 hover:border-stone-500',
      danger: 'bg-red-500 text-white hover:bg-red-400 shadow-lg shadow-red-500/10',
      ghost: 'bg-transparent text-stone-400 hover:text-stone-200 hover:bg-stone-800/50',
      outline: 'bg-transparent border border-stone-700 text-stone-300 hover:text-white hover:border-amber-400'
    };

    return `${base} ${sizes[this.size]} ${variants[this.variant]} ${this.customClass}`;
  }

  handleClick(event: Event) {
    if (!this.disabled) {
      this.btnClick.emit(event);
    }
  }
}
