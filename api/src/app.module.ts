import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DatabaseModule } from './database/database.module.js';
import * as schema from './db/schema/index.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LearningProgressModule } from './learning-progress/learning-progress.module.js';
import { AuthModule } from '@thallesp/nestjs-better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { betterAuth } from 'better-auth';
import { DATABASE_CONNECTION } from './database/database.connection.js';
import { CoursesModule } from './courses/courses.module.js';
import { FileMailTransport, FileTemplateEngine, Mailer, MailModule } from '@nestjs/mail';
import { join } from 'path';
import { VerificationMail } from './mail/verification.mail.js';
import { ResetPasswordMail } from './mail/reset-password.mail.js';
import { mailTransport } from './mail-transport.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

function parseTrustedOrigins(configuredOrigins: string): string[] {
  const origins = configuredOrigins
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

  if (origins.length === 0) {
    throw new Error('TRUSTED_ORIGINS must contain at least one origin.');
  }

  return origins;
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    AuthModule.forRootAsync({
      imports: [DatabaseModule, ConfigModule],
      useFactory: async (database: NodePgDatabase, configService: ConfigService, mailer: Mailer,) => ({
        auth: betterAuth({
          database: drizzleAdapter(database, {
            provider: "pg",
            schema: schema,
          }),
          trustedOrigins: parseTrustedOrigins(
            configService.getOrThrow('TRUSTED_ORIGINS'),
          ),
          baseURL: configService.getOrThrow('BETTER_AUTH_URL'),
          user: {
            additionalFields: {
              role: {
                type: "string",
                required: false,
                defaultValue: "student",
                input: false
              }
            }
          },
          emailAndPassword: {
            enabled: true,
            sendResetPassword: async ({ user, url, token }, request) => {
              try {

                await mailer
                  .send(ResetPasswordMail, {
                    to: user.email,
                    data: { name: user.name, url },
                  })

              } catch (error) {
                console.error("Password reset email failed", error);
                throw error;
              }
            },
            onPasswordReset: async ({ user }, request) => {
              // your logic here
              console.log(`Password for user ${user.email} has been reset.`);
            },
          },
          emailVerification: {
            sendOnSignUp: true,
            sendVerificationEmail: async ({ user, url, token }, request) => {
              try {

                await mailer
                  .send(VerificationMail, {
                    to: user.email,
                    data: { name: user.name, url },
                  })

              } catch (error) {
                console.error("Verification email failed", error);
                throw error;
              }
            },
          },
          socialProviders: {
            facebook: {
              clientId: process.env.FACEBOOK_CLIENT_ID as string,
              clientSecret: process.env.FACEBOOK_CLIENT_SECRET as string,
            },
          }

        })

      }),
      inject: [DATABASE_CONNECTION, ConfigService, Mailer],

    }),
    MailModule.forRootAsync({
      useFactory: () => ({
        transport: mailTransport(),
        templates: new FileTemplateEngine({
          dir: join(import.meta.dirname, 'mail/templates'),
          layout: 'layout',
          cache: process.env.NODE_ENV === 'production',
        }),
        from: process.env.MAIL_FROM ?? "Karatu <noreply@mail.neb23.xyz>",
      }),
    }),
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com
    ObserveModule.forRoot({
      appKey: 'YOUR_APP_KEY',
      appSecret: 'YOUR_APP_SECRET',
      serviceId: 'api',

    }),
    LearningProgressModule,
    CoursesModule,
  ],
  controllers: [AppController],
  providers: [AppService, VerificationMail, ResetPasswordMail],
})
export class AppModule { }
