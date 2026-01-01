import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from 'src/app/core/services/auth.service';
import { JobSeekerProfileService } from 'src/app/core/services/job-seeker-profile.service';
import { NotificationService } from 'src/app/core/services/notification.service';
import { ResumeService } from 'src/app/core/services/resume.service';
import { Resume } from 'src/app/models/job-application.model';
import { JobSeekerProfile } from 'src/app/models/jobseeker-profile.model';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit, OnDestroy {

  profile: JobSeekerProfile | null = null;
  isLoading = true;
  isEditing = false;

  /** UI state */
  currentSection: 'summary' | 'education' | 'experience' | 'skills' | 'certifications' = 'summary';
  isUploading = false;

  /** User */
  userId!: number;
  // modal state
showPreviewModal = false;
previewUrl: string | null = null;
previewResumeName = '';
selectedResume: Resume | null = null;



  /** Subscriptions */
  private subscriptions = new Subscription();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private profileService: JobSeekerProfileService,
    private notificationService: NotificationService,
    private resumeService: ResumeService
  ) {}

  /* =========================
     LIFECYCLE
     ========================= */

  ngOnInit(): void {
    this.loadProfile();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  /* =========================
     PROFILE
     ========================= */

  private loadProfile(): void {
    const currentUser = this.authService.getCurrentUserSnapshot();
    if (!currentUser) return;

    this.userId = currentUser.id;
    this.isLoading = true;

    this.subscriptions.add(
      this.profileService.getProfileByUserId(this.userId).subscribe({
        next: (profile) => {
          this.profile = profile;
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error loading profile:', error);
          this.notificationService.showError('Failed to load profile');
          this.isLoading = false;
        }
      })
    );
  }

  navigateToEdit(): void {
    this.router.navigate(['/job-seeker/profile/edit']);
  }

  setActiveSection(section: typeof this.currentSection): void {
    this.currentSection = section;
  }

  getProfileCompleteness(): void {
    this.subscriptions.add(
      this.profileService.getProfileCompleteness(this.userId).subscribe({
        next: (completeness) => {
          console.log('Profile completeness:', completeness);
        },
        error: (error) => {
          console.error('Error getting profile completeness:', error);
        }
      })
    );
  }
 
  /* =========================
     RESUME ACTIONS
     ========================= */

  /** ✅ Secure backend download */
  downloadResumeFile(resume: Resume): void {
    this.resumeService.downloadResume(resume.id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = resume.fileUrl || 'resume.pdf';
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => {
        this.notificationService.showError('Failed to download resume');
      }
    });
  }

  /** Upload resume */
  onResumeSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    this.isUploading = true;

    this.resumeService.uploadResume(file).subscribe({
      next: () => {
        this.notificationService.showSuccess('Resume uploaded successfully');
        this.isUploading = false;
        this.loadProfile();
        input.value = '';
      },
      error: () => {
        this.isUploading = false;
        this.notificationService.showError('Resume upload failed');
      }
    });
  }

  deleteResume(resumeId: number): void {
    if (!confirm('Are you sure you want to delete this resume?')) return;

    this.subscriptions.add(
      this.resumeService.deleteResume(resumeId).subscribe({
        next: () => {
          this.notificationService.showSuccess('Resume deleted successfully');
          this.loadProfile();
        },
        error: (err) => {
          console.error('Delete resume error:', err);
          this.notificationService.showError(
            err?.error?.message || 'Cannot delete this resume'
          );
        }
      })
    );
  }

  setPrimaryResume(resumeId: number): void {
    this.subscriptions.add(
      this.resumeService.setPrimary(resumeId).subscribe({
        next: () => {
          this.notificationService.showSuccess('Primary resume updated');
          this.loadProfile();
        },
        error: (err) => {
          console.error('Set primary error:', err);
          this.notificationService.showError('Failed to update primary resume');
        }
      })
    );
  }

 openResumePreview(resume: Resume): void {
  this.selectedResume = resume; // ✅ store it
  this.previewResumeName = resume.fileUrl || 'Resume';

  this.resumeService.downloadResume(resume.id).subscribe({
    next: (blob) => {
      this.previewUrl = URL.createObjectURL(blob);
      this.showPreviewModal = true;
    },
    error: () => {
      this.notificationService.showError('Unable to preview resume');
    }
  });
}

closePreviewModal(): void {
  if (this.previewUrl) {
    URL.revokeObjectURL(this.previewUrl);
  }

  this.previewUrl = null;
  this.selectedResume = null; // ✅ cleanup
  this.showPreviewModal = false;
}



  /* =========================
     COUNTERS (USED IN TEMPLATE)
     ========================= */

  getSkillsCount(): number {
    return this.profile?.skills?.length || 0;
  }

  getEducationCount(): number {
    return this.profile?.education?.length || 0;
  }

  getExperienceCount(): number {
    return this.profile?.experience?.length || 0;
  }

  getCertificationsCount(): number {
    return this.profile?.certifications?.length || 0;
  }

  /* =========================
     UTIL
     ========================= */

  formatDate(date: Date | string | null | undefined): string {
    if (!date) return 'Present';

    try {
      const dateObj = typeof date === 'string' ? new Date(date) : date;
      if (isNaN(dateObj.getTime())) return 'Present';

      return dateObj.toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return 'Present';
    }
  }
}