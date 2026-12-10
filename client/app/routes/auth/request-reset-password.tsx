"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { usePostHog } from "@posthog/react";
import { Button } from "~/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { requestPasswordReset } from "~/lib/auth-client";

// ─── Zod schema ────────────────────────────────────────────────────────────────
const requestResetPwdSchema = z.object({
    email: z
        .string()
        .min(1, "Email is required")
        .email("Please enter a valid email address"),
   
});

type RequestResetPwdFormErrors = Partial<Record<keyof z.infer<typeof requestResetPwdSchema>, string>>;



// ─── Component ─────────────────────────────────────────────────────────────────
export default function RequestResetPassword() {
   
    const posthog = usePostHog();

    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<RequestResetPwdFormErrors>({});

    /** Validate a single field on blur for inline feedback */
    function validateField(field: keyof RequestResetPwdFormErrors, value: string) {
        const result = requestResetPwdSchema.shape[field].safeParse(value);
        setErrors((prev) => ({
            ...prev,
            [field]: result.success ? undefined : result.error.issues[0].message,
        }));
    }

    /** Full form validation before submit; returns true when valid */
    function validateAll(): boolean {
        const result = requestResetPwdSchema.safeParse({ email });
        if (result.success) {
            setErrors({});
            return true;
        }
        const fieldErrors: RequestResetPwdFormErrors = {};
        for (const issue of result.error.issues) {
            const key = issue.path[0] as keyof RequestResetPwdFormErrors;
            if (!fieldErrors[key]) fieldErrors[key] = issue.message;
        }
        setErrors(fieldErrors);
        return false;
    }

 

    async function handlePasswordResetRequest() {
        if (!email) {
            toast.error("Please enter your email to reset your password.");
            return;
        }

        setLoading(true);
        toast.info("Sending password reset email...");

        const { data, error } = await requestPasswordReset({
            email,
            redirectTo: `${window.location.origin}/reset-password`,
        });

        if (error) {
            toast.error(error.message);
            setLoading(false);
            return;
        }

        console.log("Password reset email sent:", data,email);

        toast.success("Password reset email sent! Please check your inbox.");
        setLoading(false);

    }

    return (
        <main className="mx-auto flex min-h-[70vh] w-full max-w-6xl items-center justify-center px-4 py-10 sm:px-6 sm:py-14">
            <Card className="w-full max-w-md rounded-lg border-border bg-card shadow-none">
                <CardHeader className="space-y-2 px-6 pb-2 pt-7 sm:px-8 sm:pt-8">
                    <CardTitle className="font-heading text-2xl font-semibold tracking-tight text-foreground">
                        Request password reset
                    </CardTitle>
                    <CardDescription className="text-sm leading-6 text-muted-foreground">
                        Enter your email below to request a password reset. You will receive an email with instructions to reset your password.
                    </CardDescription>
                </CardHeader>
                <CardContent className="px-6 pb-7 pt-5 sm:px-8 sm:pb-8">
                    <div className="grid gap-5">
                        {/* Email */}
                        <div className="grid gap-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="m@example.com"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                onBlur={() => validateField("email", email)}
                                aria-invalid={!!errors.email}
                                aria-describedby={errors.email ? "email-error" : undefined}
                                className={errors.email ? "border-destructive focus-visible:ring-destructive" : ""}
                            />
                            {errors.email && (
                                <p id="email-error" className="text-xs text-destructive">
                                    {errors.email}
                                </p>
                            )}
                        </div>

                        {/* Submit */}
                        <Button
                            type="submit"
                            className="min-h-11 w-full"
                            disabled={loading}
                            onClick={handlePasswordResetRequest}
                        >
                            {loading ? <Loader2 size={16} className="animate-spin" /> : "Request Reset Password"}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </main>
    );
}