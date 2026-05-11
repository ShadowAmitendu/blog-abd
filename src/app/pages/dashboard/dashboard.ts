import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { ManagePosts } from './components/manage-posts/manage-posts';
import { SiteContent } from './components/site-content/site-content';
import { SecuritySettings } from '../../shared/components/security-settings/security-settings';
import { ProfileSettings } from './components/profile-settings/profile-settings';
import { ManageAuthors } from './components/manage-authors/manage-authors';

@Component({
  selector: 'app-dashboard',
  imports: [
    CommonModule,    
    ManagePosts,
    SiteContent,
    SecuritySettings,
    ProfileSettings,
    ManageAuthors,
  ],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css'],
})
export class Dashboard {
  auth = inject(AuthService);

  activeTab = signal<'posts' | 'site_config' | 'settings' | 'profile' | 'authors'>(
    (localStorage.getItem('admin_active_tab') as any) || 'posts'
  );
  isMobileMenuOpen = signal(false);
  isNavigating = signal(false);

  mfaRequired = computed(() => {
    const user = this.auth.currentUser();
    return user ? !user.mfa : false;
  });

  selectTab(tab: 'posts' | 'site_config' | 'settings' | 'profile' | 'authors') {
    if (this.activeTab() === tab) {
      this.isMobileMenuOpen.set(false);
      return;
    }
    
    this.isNavigating.set(true);
    this.isMobileMenuOpen.set(false);
    
    // Near-instant transition for "snappy" feel, but still triggers progress bar signal
    setTimeout(() => {
      this.activeTab.set(tab);
      localStorage.setItem('admin_active_tab', tab);
      setTimeout(() => {
        this.isNavigating.set(false);
      }, 150); // Faster exit
    }, 50); // Faster entry
  }

  logout() {
    this.auth.logout();
  }
}
