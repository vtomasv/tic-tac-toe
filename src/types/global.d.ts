declare global {
  namespace NodeJS {
    interface Global {
      __db: {
        sqlite: ReturnType<typeof import('better-sqlite3').default>;
        db: ReturnType<typeof import('drizzle-orm/better-sqlite3').drizzle<any>>;
      };
    }
  }
}

export {};
