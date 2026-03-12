import { Component, OnInit, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { ChatService } from '../../services/chat.service';

interface Message {
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
}

@Component({
  selector: 'app-chat',
  standalone: false,
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css']
})
export class ChatComponent implements OnInit, AfterViewChecked {
  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;
  
  messages: Message[] = [];
  currentMessage = '';
  isLoading = false;
  
  // Document Context
  isUploading = false;
  uploadError = '';
  uploadedDocumentId?: string;
  uploadedDocumentName?: string;

  constructor(private chatService: ChatService) {}

  ngOnInit(): void {
    // Optional: Add a welcome message from the bot
  }

  ngAfterViewChecked() {        
    this.scrollToBottom();        
  } 

  scrollToBottom(): void {
    try {
        this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
    } catch(err) { }                 
  }

  sendMessage() {
    if (!this.currentMessage.trim() || this.isLoading) return;

    const userText = this.currentMessage;
    this.messages.push({ text: userText, sender: 'user', timestamp: new Date() });
    
    this.currentMessage = '';
    this.isLoading = true;

    this.chatService.sendMessage(userText, this.uploadedDocumentId).subscribe({
      next: (response) => {
        this.messages.push({
          text: response.answer,
          sender: 'bot',
          timestamp: new Date()
        });
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Chat error:', err);
        this.messages.push({
          text: 'Sorry, I encountered an error while trying to answer that.',
          sender: 'bot',
          timestamp: new Date()
        });
        this.isLoading = false;
      }
    });
  }

  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        this.uploadError = 'Please upload a PDF file.';
        return;
      }
      
      this.uploadError = '';
      this.isUploading = true;
      
      this.chatService.uploadPdf(file).subscribe({
        next: (response) => {
          this.uploadedDocumentId = response.documentId;
          this.uploadedDocumentName = response.documentName;
          this.isUploading = false;
          
          // Add system message
          this.messages.push({
            text: `Document '${this.uploadedDocumentName}' loaded successfully. You can now ask questions about it!`,
            sender: 'bot',
            timestamp: new Date()
          });
        },
        error: (err) => {
          console.error('Upload error:', err);
          this.uploadError = err.error?.error || 'Failed to process document.';
          this.isUploading = false;
        }
      });
    }
  }

  clearDocument() {
    this.uploadedDocumentId = undefined;
    this.uploadedDocumentName = undefined;
    
    this.messages.push({
      text: 'Document context cleared. I will now answer from my general knowledge.',
      sender: 'bot',
      timestamp: new Date()
    });
  }
}
