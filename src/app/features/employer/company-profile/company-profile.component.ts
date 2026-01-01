import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { AuthService } from 'src/app/core/services/auth.service';
import { CompanyService } from 'src/app/core/services/company.service';
import { CompanyReview } from 'src/app/models/company-review.model';
import { Company } from 'src/app/models/company.model';
import { User } from 'src/app/models/user.model';
import { ToastService } from 'src/app/services/toast.service';

@Component({
  selector: 'app-company-profile',
  templateUrl: './company-profile.component.html',
  styleUrls: ['./company-profile.component.scss']
})
export class CompanyProfileComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  
  @ViewChild('logoInput') logoInput!: ElementRef<HTMLInputElement>;
  @ViewChild('coverInput') coverInput!: ElementRef<HTMLInputElement>;
  
  company: Company | null = null;
  reviews: CompanyReview[] = [];
  currentUser: User | null = null;
  
  loading = true;
  loadingReviews = false;
  uploadingLogo = false;
  uploadingCover = false;
  removingLogo = false;
  removingCover = false;
  
  // Stats
  stats = {
    totalJobs: 0,
    activeJobs: 0,
    totalApplications: 0,
    averageRating: 0
  };
  
  // Rating breakdown
  ratingBreakdown = [
    { stars: 5, count: 0, percentage: 0 },
    { stars: 4, count: 0, percentage: 0 },
    { stars: 3, count: 0, percentage: 0 },
    { stars: 2, count: 0, percentage: 0 },
    { stars: 1, count: 0, percentage: 0 }
  ];

  constructor(
    private companyService: CompanyService,
    private authService: AuthService,
    private toastService: ToastService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadCompany();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadCompany(): void {
    this.loading = true;
    
    // Get current user first
    this.currentUser = this.authService.getCurrentUserSnapshot();
    
    if (!this.currentUser) {
      this.router.navigate(['/auth/login']);
      this.loading = false;
      return;
    }
    
    // Try to get user's companies
    this.companyService.getCompaniesByOwner(this.currentUser.id, { page: 0, size: 1 })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          if (response.items && response.items.length > 0) {
            this.company = response.items[0];
            // Load company details
            this.loadCompanyDetails(this.company.id);
          } else {
            // No company found
            this.loading = false;
            this.company = null;
          }
        },
        error: (error) => {
          console.error('Failed to load company:', error);
          this.loading = false;
          this.company = null;
          this.toastService.error('Failed to load company profile');
        }
      });
  }

  private loadCompanyDetails(companyId: number): void {
    this.companyService.get(companyId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (company) => {
          this.company = company;
          this.loading = false;
          
          // After company is loaded, load reviews and stats
          if (this.company) {
            this.loadReviews();
            this.loadStats();
          }
        },
        error: (error) => {
          console.error('Failed to load company details:', error);
          this.loading = false;
          this.toastService.error('Failed to load company details');
        }
      });
  }

  private loadReviews(): void {
    if (!this.company?.id) {
      return;
    }
    
    this.loadingReviews = true;
    this.companyService.listReviews(this.company.id, { page: 0, size: 5 })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          this.reviews = response.items || [];
          this.calculateRatingBreakdown();
          this.loadingReviews = false;
        },
        error: (error) => {
          console.error('Failed to load reviews:', error);
          this.loadingReviews = false;
        }
      });
  }

  private loadStats(): void {
    // This should be replaced with actual API calls
    // For now, set some realistic default values
    if (this.company) {
      this.stats = {
        totalJobs: 0, // Will be populated from API
        activeJobs: 0, // Will be populated from API
        totalApplications: 0, // Will be populated from API
        averageRating: this.reviews.length > 0 
          ? this.reviews.reduce((sum, r) => sum + r.rating, 0) / this.reviews.length 
          : 0
      };
    }
  }

  private calculateRatingBreakdown(): void {
    if (!this.reviews.length) return;
    
    const totalReviews = this.reviews.length;
    this.ratingBreakdown.forEach(rating => {
      rating.count = this.reviews.filter(r => Math.round(r.rating) === rating.stars).length;
      rating.percentage = Math.round((rating.count / totalReviews) * 100);
    });
    
    // Update average rating in stats
    this.stats.averageRating = this.reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews;
  }

  // Logo Upload Methods
  triggerLogoUpload(): void {
    if (this.logoInput?.nativeElement) {
      this.logoInput.nativeElement.click();
    }
  }

  onLogoSelected(event: any): void {
    const file = event.target.files[0];
    if (!file) return;

    if (!this.validateImageFile(file)) {
      this.toastService.error('Please select a valid image file (JPG, PNG, GIF) under 5MB');
      return;
    }

    this.uploadLogo(file);
  }

  uploadLogo(file: File): void {
    if (!this.company?.id) {
      this.toastService.error('No company selected');
      return;
    }

    this.uploadingLogo = true;
    this.companyService.uploadLogo(this.company.id, file)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updatedCompany) => {
          this.company = updatedCompany;
          this.uploadingLogo = false;
          this.toastService.success('Logo uploaded successfully');
          this.resetFileInput(this.logoInput);
        },
        error: (error) => {
          console.error('Failed to upload logo:', error);
          this.uploadingLogo = false;
          this.toastService.error(error?.error?.message || 'Failed to upload logo');
        }
      });
  }

  removeLogo(): void {
    if (!this.company?.id || !this.company.logoUrl) return;

    if (!confirm('Are you sure you want to remove the logo?')) return;

    this.removingLogo = true;
    this.companyService.deleteLogo(this.company.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          if (this.company) {
            this.company.logoUrl = undefined;
          }
          this.removingLogo = false;
          this.toastService.success('Logo removed successfully');
        },
        error: (error) => {
          console.error('Failed to remove logo:', error);
          this.removingLogo = false;
          this.toastService.error(error?.error?.message || 'Failed to remove logo');
        }
      });
  }

  // Cover Image Upload Methods
  triggerCoverUpload(): void {
    if (this.coverInput?.nativeElement) {
      this.coverInput.nativeElement.click();
    }
  }

  onCoverSelected(event: any): void {
    const file = event.target.files[0];
    if (!file) return;

    if (!this.validateImageFile(file)) {
      this.toastService.error('Please select a valid image file (JPG, PNG, GIF) under 5MB');
      return;
    }

    this.uploadCover(file);
  }

  uploadCover(file: File): void {
    if (!this.company?.id) {
      this.toastService.error('No company selected');
      return;
    }

    this.uploadingCover = true;
    this.companyService.uploadCover(this.company.id, file)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updatedCompany) => {
          this.company = updatedCompany;
          this.uploadingCover = false;
          this.toastService.success('Cover image uploaded successfully');
          this.resetFileInput(this.coverInput);
        },
        error: (error) => {
          console.error('Failed to upload cover:', error);
          this.uploadingCover = false;
          this.toastService.error(error?.error?.message || 'Failed to upload cover image');
        }
      });
  }

  removeCover(): void {
    if (!this.company?.id || !this.company.coverImageUrl) return;

    if (!confirm('Are you sure you want to remove the cover image?')) return;

    this.removingCover = true;
    this.companyService.deleteCover(this.company.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          if (this.company) {
            this.company.coverImageUrl = undefined;
          }
          this.removingCover = false;
          this.toastService.success('Cover image removed successfully');
        },
        error: (error) => {
          console.error('Failed to remove cover:', error);
          this.removingCover = false;
          this.toastService.error(error?.error?.message || 'Failed to remove cover image');
        }
      });
  }

  private validateImageFile(file: File): boolean {
    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/jpg'];
    const maxSize = 5 * 1024 * 1024; // 5MB

    if (!validTypes.includes(file.type.toLowerCase())) {
      return false;
    }

    if (file.size > maxSize) {
      return false;
    }

    return true;
  }

  private resetFileInput(elementRef: ElementRef): void {
    if (elementRef?.nativeElement) {
      elementRef.nativeElement.value = '';
    }
  }

  // Navigation and UI Methods
  editProfile(): void {
    this.router.navigate(['/employer/company-profile/edit']);
  }

  getIndustryIcon(industry: string): string {
    const icons: { [key: string]: string } = {
      'Technology': 'fas fa-laptop-code',
      'Finance': 'fas fa-chart-line',
      'Healthcare': 'fas fa-heartbeat',
      'Education': 'fas fa-graduation-cap',
      'Retail': 'fas fa-shopping-cart',
      'Manufacturing': 'fas fa-industry',
      'Hospitality': 'fas fa-concierge-bell',
      'Construction': 'fas fa-hard-hat'
    };
    return icons[industry] || 'fas fa-building';
  }

  getCompanySizeLabel(size: string | undefined): string {
    if (!size) return 'Not specified';
    
    const labels: { [key: string]: string } = {
      '1-10': '1-10 employees',
      '11-50': '11-50 employees',
      '51-200': '51-200 employees',
      '201-500': '201-500 employees',
      '501-1000': '501-1000 employees',
      '1000+': '1000+ employees'
    };
    return labels[size] || size;
  }

  formatWebsite(url: string): string {
    if (!url) return '#';
    if (!url.startsWith('http')) {
      return `https://${url}`;
    }
    return url;
  }

  getSocialIcon(type: string): string {
    const iconMap: { [key: string]: string } = {
      'WEBSITE': 'fa-globe',
      'LINKEDIN': 'fa-linkedin-in',
      'FACEBOOK': 'fa-facebook-f',
      'TWITTER': 'fa-twitter',
      'INSTAGRAM': 'fa-instagram',
      'YOUTUBE': 'fa-youtube',
      'GITHUB': 'fa-github'
    };
    return iconMap[type] || 'fa-link';
  }

  getSocialIconClass(type: string): string {
    const classMap: { [key: string]: string } = {
      'LINKEDIN': 'text-primary',
      'FACEBOOK': 'text-primary',
      'TWITTER': 'text-info',
      'INSTAGRAM': 'text-danger',
      'YOUTUBE': 'text-danger',
      'GITHUB': 'text-dark',
      'WEBSITE': 'text-secondary'
    };
    return classMap[type] || 'text-muted';
  }

  getSocialLabel(type: string): string {
    const labelMap: { [key: string]: string } = {
      'WEBSITE': 'Website',
      'LINKEDIN': 'LinkedIn',
      'FACEBOOK': 'Facebook',
      'TWITTER': 'Twitter',
      'INSTAGRAM': 'Instagram',
      'YOUTUBE': 'YouTube',
      'GITHUB': 'GitHub'
    };
    return labelMap[type] || type;
  }
  
  getRoundedAverageRating(): number {
    return Math.round(this.stats.averageRating);
  }

  // Refresh methods
  refreshCompany(): void {
    if (this.company?.id) {
      this.loadCompanyDetails(this.company.id);
    }
  }

  refreshReviews(): void {
    this.loadReviews();
  }
}
