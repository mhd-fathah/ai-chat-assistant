import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private apiUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) { }

  uploadPdf(file: File): Observable<any> {
    const formData = new FormData();
    formData.append('document', file);
    return this.http.post(`${this.apiUrl}/upload`, formData);
  }

  sendMessage(question: string, documentId?: string): Observable<any> {
    const body = { question, documentId };
    return this.http.post(`${this.apiUrl}/chat`, body);
  }
}
