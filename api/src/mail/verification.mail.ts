import { Injectable } from '@nestjs/common';
import type {  Mailable } from '@nestjs/mail';

export interface AuthEmailPayload {
    name?: string;
    url: string;
}

@Injectable()
export class VerificationMail implements Mailable<AuthEmailPayload> {
    render({ name, url }: AuthEmailPayload) {
        return {
            subject: 'Verify your email address',

            template: 'verify-email',

            context: {
                name,
                url
            }
        };
    }
}