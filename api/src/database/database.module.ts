import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { DATABASE_CONNECTION } from './database.connection.js';
import * as schema from '../db/schema.js'; // your drizzle schema

@Global()
@Module({

    providers: [{
        provide: DATABASE_CONNECTION,
        useFactory: async (configService: ConfigService) => {
            // Create and return your database connection here
            const pool = new Pool({
                connectionString: configService.getOrThrow('DATABASE_URL'),
            });
            pool.on('error', (error) => {
                console.error('Unexpected database connection error:', error);
            });

            try {
                await pool.query('SELECT 1');
                console.log('Database connection established successfully.');
            } catch (error) {
                console.error('Failed to connect to the database:', error);
                throw error;
            }

            return drizzle(pool, {
                schema: schema,
            });
        },
        inject: [ConfigService],
    }],
    exports: [DATABASE_CONNECTION],
})
export class DatabaseModule {}
