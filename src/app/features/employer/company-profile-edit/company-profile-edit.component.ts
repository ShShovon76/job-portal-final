import { Component, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/core/services/auth.service';
import { CompanyService } from 'src/app/core/services/company.service';
import { SocialLinkType } from 'src/app/enums/social-link-type.enum';
import { Company } from 'src/app/models/company.model';
import { ToastService } from 'src/app/services/toast.service';

@Component({
  selector: 'app-company-profile-edit',
  templateUrl: './company-profile-edit.component.html',
  styleUrls: ['./company-profile-edit.component.scss']
})
export class CompanyProfileEditComponent implements OnInit {

  company!: Company;
  form!: FormGroup;

  loading = true;
  saving = false;

  logoPreview?: string;
  coverPreview?: string;

  selectedLogo?: File;
  selectedCover?: File;

  socialTypes = Object.values(SocialLinkType);

  constructor(
    private fb: FormBuilder,
    private companyService: CompanyService,
    private authService: AuthService,
    private router: Router,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    this.loadCompany();
  }

  loadCompany() {
    const user = this.authService.getCurrentUserSnapshot();
    if (!user?.id) return;

    this.companyService.getCompaniesByOwner(user.id).subscribe({
      next: res => {
        if (!res.items.length) {
          this.loading = false;
          return;
        }

        this.company = res.items[0];
        this.initForm(this.company);
        this.logoPreview = this.company.logoUrl || undefined;
        this.coverPreview = this.company.coverImageUrl || undefined;

        this.loading = false;
      },
      error: () => {
        this.toast.error('Failed to load company');
        this.loading = false;
      }
    });
  }

  initForm(company: Company) {
    this.form = this.fb.group({
      name: [company.name, Validators.required],
      industry: [company.industry, Validators.required],
      companySize: [company.companySize],
      about: [company.about],
      website: [company.website],
      email: [company.email, [Validators.email]],
      phone: [company.phone],
      address: [company.address],
      foundedYear: [company.foundedYear],

      socialLinks: this.fb.array(
        (company.socialLinks || []).map(link =>
          this.fb.group({
            type: [link.type, Validators.required],
            url: [link.url, Validators.required]
          })
        )
      )
    });
  }

  get socialLinks(): FormArray {
    return this.form.get('socialLinks') as FormArray;
  }

  addSocialLink() {
    this.socialLinks.push(
      this.fb.group({
        type: [SocialLinkType.WEBSITE, Validators.required],
        url: ['', Validators.required]
      })
    );
  }

  removeSocialLink(index: number) {
    this.socialLinks.removeAt(index);
  }

  onLogoChange(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    this.selectedLogo = file;
    this.logoPreview = URL.createObjectURL(file);
  }

  onCoverChange(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    this.selectedCover = file;
    this.coverPreview = URL.createObjectURL(file);
  }

  removeLogo() {
    if (!this.company?.id) return;

    this.companyService.deleteLogo(this.company.id).subscribe(() => {
      this.logoPreview = undefined;
      this.toast.success('Logo removed');
    });
  }

  removeCover() {
    if (!this.company?.id) return;

    this.companyService.deleteCover(this.company.id).subscribe(() => {
      this.coverPreview = undefined;
      this.toast.success('Cover removed');
    });
  }

  save() {
    if (!this.form.valid || !this.company?.id) return;

    this.saving = true;

    const payload = {
      ...this.form.value,
      socialLinks: this.form.value.socialLinks
    };

    this.companyService
      .updateCompany(this.company.id, payload, this.selectedLogo, this.selectedCover)
      .subscribe({
        next: updated => {
          this.company = updated;
          this.toast.success('Company profile updated successfully');
          this.saving = false;
          this.router.navigate(['/employer/company-profile']);
        },
        error: err => {
          console.error(err);
          this.toast.error('Failed to update company');
          this.saving = false;
        }
      });
  }
}
