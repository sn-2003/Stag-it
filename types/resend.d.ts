declare module 'resend' {
  export class Resend {
    constructor(apiKey?: string);
    
    emails: {
      send: (params: {
        from: string;
        to: string | string[];
        subject: string;
        html: string;
        text?: string;
        replyTo?: string | string[];
        cc?: string | string[];
        bcc?: string | string[];
        attachments?: Array<{
          filename: string;
          content: string | Buffer;
          contentType?: string;
        }>;
        headers?: Record<string, string>;
      }) => Promise<{
        id: string;
      }>;
    };
  }
}
