import { Injectable } from '@nestjs/common';
import type {  Mailable } from '@nestjs/mail';
import type { AuthEmailPayload } from './verification.mail.js';

@Injectable()
export class ResetPasswordMail implements Mailable<AuthEmailPayload> {
    render({ name, url }: AuthEmailPayload) {
        return {
            subject: 'Reset your password',

            template: 'reset-password',

            context: {
                name,
                url
            }
        };
    }
}
