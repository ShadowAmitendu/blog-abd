import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './reusable/header/header';
import { Footer } from './reusable/footer/footer';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('amitendu blog');
}
