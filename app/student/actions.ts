"use server"

export async function verifyResetPassword(password: string) {
    // Hidden entirely from the user's browser bundle
    const securePassword = process.env.ADMIN_RESET_PASSWORD || "admin123";
    return password === securePassword;
}
