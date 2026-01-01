import { Injectable } from '@angular/core';
import { ApiService } from './api.service';
import { Resume } from 'src/app/models/job-application.model';

@Injectable({
  providedIn: 'root'
})
export class ResumeService {

  constructor(private api: ApiService) {}

  getResumes() {
    return this.api.get<Resume[]>(`/resumes`);
  }

  uploadResume(file: File, title?: string) {
    const form = new FormData();
    form.append('file', file);
    if (title) form.append('title', title);

    return this.api.post<Resume>(`/resumes`, form);
  }

  deleteResume(resumeId: number) {
    return this.api.delete(`/resumes/${resumeId}`);
  }

  setPrimary(resumeId: number) {
    return this.api.put(`/resumes/${resumeId}/primary`, {});
  }

  downloadResume(resumeId: number) {
    return this.api.getBlob(`/resumes/${resumeId}/download`);
  }
}
