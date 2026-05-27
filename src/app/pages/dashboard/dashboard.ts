import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ManagePosts } from './components/manage-posts/manage-posts';
import { SiteContent } from './components/site-content/site-content';
import { SecuritySettings } from '../../shared/components/security-settings/security-settings';
import { ProfileSettings } from './components/profile-settings/profile-settings';
import { ManageAuthors } from './components/manage-authors/manage-authors';
import { MediaLibrary } from '../../shared/components/media-library/media-library';

@Component({
  selector: 'app-dashboard',
  imports: [
    CommonModule,
    ManagePosts,
    SiteContent,
    SecuritySettings,
    ProfileSettings,
    ManageAuthors,
    MediaLibrary,
  ],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css'],
})
export class Dashboard implements OnInit {
  auth = inject(AuthService);
  activeTab = signal<'posts' | 'media' | 'site_config' | 'settings' | 'profile' | 'authors'>('posts');
  isMobileMenuOpen = signal(false);
  isNavigating = signal(false);
  mfaRequired = computed(() => {
    const user = this.auth.currentUser();
    return user ? !user.mfa : false;
  });
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  ngOnInit() {
    this.setInitialTab();
  }

  selectTab(tab: 'posts' | 'media' | 'site_config' | 'settings' | 'profile' | 'authors') {
    if (this.activeTab() === tab) {
      this.isMobileMenuOpen.set(false);
      return;
    }

    this.isNavigating.set(true);
    this.isMobileMenuOpen.set(false);

    // Near-instant transition for "snappy" feel, but still triggers progress bar signal
    setTimeout(() => {
      this.activeTab.set(tab);
      sessionStorage.setItem('admin_active_tab', tab);
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { tab },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
      setTimeout(() => {
        this.isNavigating.set(false);
      }, 150); // Faster exit
    }, 50); // Faster entry
  }

  logout() {
    this.auth.logout();
  }

  private setInitialTab() {
    const tabParam = this.route.snapshot.queryParamMap.get('tab');
    if (this.isValidTab(tabParam)) {
      this.activeTab.set(tabParam);
      sessionStorage.setItem('admin_active_tab', tabParam);
      return;
    }

    const stored = sessionStorage.getItem('admin_active_tab');
    if (this.isValidTab(stored)) {
      this.activeTab.set(stored);
    }
  }

  private isValidTab(
    value: string | null,
  ): value is 'posts' | 'media' | 'site_config' | 'settings' | 'profile' | 'authors' {
    return (
      value === 'posts' ||
      value === 'media' ||
      value === 'site_config' ||
      value === 'settings' ||
      value === 'profile' ||
      value === 'authors'
    );
  }
}
