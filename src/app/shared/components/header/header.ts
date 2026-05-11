import { CommonModule } from '@angular/common';
import { Component, HostListener } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterModule } from '@angular/router';
import { environment } from '../../../../environments/environment';

/**
 * Global site header with responsive navigation.
 *
 * Features:
 * - Sticky positioning with a scroll-triggered visual state change.
 * - Desktop inline nav links + mobile hamburger menu overlay.
 * - Site name branding pulled from the environment config.
 */
@Component({
  selector: 'app-header',
  imports: [CommonModule, RouterModule, RouterLink, RouterLinkActive],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  /** Site name displayed in the header brand area. */
  readonly siteName = environment.siteName;

  /** Whether the mobile navigation drawer is open. */
  isMobileMenuOpen = false;

  /** Whether the user has scrolled past the initial threshold (20px). */
  isScrolled = false;

  /** Navigation links rendered in both desktop and mobile menus. */
  navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Blog', path: '/blog' },
    { label: 'About', path: '/about' },
  ];

  /** Public entry point for guest authors. */
  authorPortalLink = { label: 'Author Portal', path: '/author/login' };

  ngOnInit(): void {}

  @HostListener('window:scroll', [])
  onWindowScroll(): void {
    this.isScrolled = window.scrollY > 20;
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen = false;
  }
}
