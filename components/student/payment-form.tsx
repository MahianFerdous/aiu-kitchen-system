"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { QrCode, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { paymentSubmitSchema, type PaymentSubmitInput } from "@/lib/validations/payment";
import { TNG_ACCOUNT_NAME } from "@/lib/constants/pricing";
import { toast } from "sonner";

interface PaymentFormProps {
  membershipId: string;
  amount: number;
  onSubmit: (data: PaymentSubmitInput) => Promise<void>;
}

export function PaymentForm({ membershipId, amount, onSubmit }: PaymentFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<PaymentSubmitInput>({
    resolver: zodResolver(paymentSubmitSchema),
    defaultValues: {
      membership_id: membershipId,
      tng_account_name: "",
      tng_payment_time: "",
    },
  });

  const handleSubmit = async (data: PaymentSubmitInput) => {
    try {
      setIsSubmitting(true);
      await onSubmit(data);
      toast.success("Payment submitted successfully!");
      form.reset();
    } catch (error) {
      toast.error("Failed to submit payment. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Payment Details</CardTitle>
        <CardDescription>
          Scan the QR code with Touch &apos;n Go eWallet to make payment
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* QR Code Section */}
        <div className="flex flex-col items-center p-6 bg-gray-50 rounded-lg">
          <div className="bg-white p-4 rounded-xl shadow-sm">
            <QrCode className="h-48 w-48 text-gray-800" />
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            Scan with TNG eWallet
          </p>
          <p className="font-medium text-gray-700">{TNG_ACCOUNT_NAME}</p>
        </div>

        {/* Amount Display */}
        <div className="text-center py-4 bg-red-50 rounded-lg">
          <p className="text-sm text-red-600 uppercase tracking-wide">
            Amount to Pay
          </p>
          <p className="text-3xl font-bold text-red-600">
            RM {amount.toFixed(2)}
          </p>
        </div>

        {/* Payment Form */}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="tng_account_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>TNG Account Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter the name shown in your TNG app"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    The name that appears on your TNG eWallet account
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="tng_payment_time"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Exact Payment Time</FormLabel>
                  <FormControl>
                    <Input
                      type="time"
                      step="1"
                      placeholder="HH:MM:SS"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    The exact time shown on your TNG payment receipt (e.g., 14:30:45)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button
              type="submit"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit Payment Request
            </Button>
          </form>
        </Form>

        {/* Instructions */}
        <div className="text-sm text-muted-foreground space-y-2 p-4 bg-blue-50 rounded-lg">
          <p className="font-medium text-blue-900">Important:</p>
          <ol className="list-decimal list-inside space-y-1 text-blue-800">
            <li>Scan QR code and complete payment in TNG app</li>
            <li>Note down the EXACT payment time from receipt</li>
            <li>Enter your TNG account name as shown in the app</li>
            <li>Submit and wait for admin approval (1-2 working days)</li>
          </ol>
        </div>
      </CardContent>
    </Card>
  );
}
