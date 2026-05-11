import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { environment } from '../../../../environments/environment';

/**
 * Global site footer with navigation links and copyright notice.
 *
 * Displays the site name, the current year (auto-updated), and a
 * set of navigation links mirroring the header for consistency.
 */
@Component({
  selector: 'app-footer',
  imports: [CommonModule, RouterModule],
  templateUrl: './footer.html',
  styleUrl: './footer.css',
})
export class Footer {
  /** Site name shown in the footer branding. */
  readonly siteName = environment.siteName;

  /** Current year for the copyright notice. */
  currentYear = new Date().getFullYear();

  /** Footer navigation links. */
  footerLinks = [
    { label: 'Home', path: '/' },
    { label: 'Blog', path: '/blog' },
    { label: 'About', path: '/about' },
    { label: 'Terms', path: '/terms' },
    { label: 'Privacy', path: '/privacy' },
  ];
}
