import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { ManagePosts } from './components/manage-posts/manage-posts';
import { SiteContent } from './components/site-content/site-content';
import { SecuritySettings } from '../../shared/components/security-settings/security-settings';
import { ProfileSettings } from './components/profile-settings/profile-settings';
import { ManageAuthors } from './components/manage-authors/manage-authors';
import { Button } from '../../shared/components/button/button';

@Component({
  selector: 'app-dashboard',
  imports: [
    CommonModule,
    Button,
    ManagePosts,
    SiteContent,
    SecuritySettings,
    ProfileSettings,
    ManageAuthors,
  ],
  templateUrl: './dashboard.html',
})
export class Dashboard {
  auth = inject(AuthService);

  activeTab = signal<'posts' | 'site_config' | 'settings' | 'profile' | 'authors'>('posts');
  isMobileMenuOpen = signal(false);

  mfaRequired = computed(() => {
    const user = this.auth.currentUser();
    return user ? !user.mfa : false;
  });

  selectTab(tab: 'posts' | 'site_config' | 'settings' | 'profile' | 'authors') {
    this.activeTab.set(tab);
    this.isMobileMenuOpen.set(false);
  }

  logout() {
    this.auth.logout();
  }
}
