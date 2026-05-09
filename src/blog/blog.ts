import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BLOG_POSTS } from './blog.data';
import { NgIconComponent, provideIcons } from '@ng-icons/core';
import {
  heroChevronDoubleLeftSolid,
  heroChevronDoubleRightSolid,
  heroChevronLeftSolid,
  heroChevronRightSolid,
} from '@ng-icons/heroicons/solid';

@Component({
  selector: 'app-blog',
  imports: [CommonModule, NgIconComponent],
  providers: [
    provideIcons({
      heroChevronDoubleLeftSolid,
      heroChevronDoubleRightSolid,
      heroChevronLeftSolid,
      heroChevronRightSolid,
    }),
  ],
  templateUrl: './blog.html',
  styleUrl: './blog.css',
})
export class Blog {
  readonly pageSize = 6;
  currentPage = 1;
  readonly posts = [
    {
      title: 'Designing calm interfaces',
      date: 'May 09, 2026',
      tag: 'UX',
      tagClass: 'border-amber-400/40 text-amber-200 bg-amber-500/10',
    },
    {
      title: 'Notes on typography systems',
      date: 'Apr 21, 2026',
      tag: 'Design',
      tagClass: 'border-sky-400/40 text-sky-200 bg-sky-500/10',
        imports: [CommonModule, RouterLink],
    {
      title: 'The ritual of shipping weekly',
      date: 'Apr 02, 2026',
      tag: 'Process',
      tagClass: 'border-emerald-400/40 text-emerald-200 bg-emerald-500/10',
    },
        readonly posts = BLOG_POSTS;
  }

  goPrev(): void {
    this.setPage(this.currentPage - 1);
  }

  goNext(): void {
    this.setPage(this.currentPage + 1);
  }
}
