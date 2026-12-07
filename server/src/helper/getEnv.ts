function getEnv(envName: string): string {
    const value = process.env[envName];

    if (value === null || value === undefined) {
        throw new Error(`Environment variable ${envName} is not defined.`);
    }

    return value;
}