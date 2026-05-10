import { config } from 'dotenv';
import * as path from 'path';
import { DataSource, DataSourceOptions } from 'typeorm';

config();

export const dataSourceOptions: DataSourceOptions = {
    type: 'postgres',
    host: process.env.PG_HOST,
    port: parseInt(process.env.PG_PORT || '5432', 10),
    username: process.env.PG_USERNAME,
    password: process.env.PG_PASSWORD,
    database: process.env.PG_DATABASE,
    ssl: process.env.PGSSLMODE === 'require' ? { rejectUnauthorized: false } : false,
    synchronize: false,

    entities: [path.join(__dirname, '**/*.entity.{ts,js}')],
    migrations: [path.join(__dirname, 'config/database/migrations/*.{ts,js}')],
    migrationsTableName: 'migrations_history',

    logging: process.env.PG_LOGGING === 'true',

    extra: {
        max: 10,
        min: 1,
        keepAlive: true,
        keepConnectionAlive: true,
        KeepAliveInitialDelayMillis: 10000,
        idleTimeoutMillis: 60000,
        statement_timeout: 30000,
        application_name: 'eboard-api-cli',

    },
}

const AppDataSource = new DataSource(dataSourceOptions);
export default AppDataSource;
