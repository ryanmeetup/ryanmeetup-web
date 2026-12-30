"use client";

import { track } from "@vercel/analytics";
import {
  Button,
  DropdownSelect,
  ErrorCallout,
  FieldError,
  FormActions,
  Input,
  RequiredFieldsNote,
  SuccessCallout,
  toast,
  Textarea,
} from "@ryanmeetup/ui";
import { sendContactMessage } from "@ryanmeetup/contact";
import { validateEmail } from "@ryanmeetup/utils";
import { Controller, useForm } from "react-hook-form";
import { useRef, useState } from "react";
import { BiMailSend as Send } from "react-icons/bi";

import {
  budgetRanges,
  collaborationTypes,
  SPONSORSHIP_INBOX,
} from "@/lib/sponsorship-program";

type PartnershipInquiryFields = {
  integration: string;
  brandName: string;
  firstName: string;
  lastName: string;
  email: string;
  goals: string;
  timing: string;
  budget: string;
  referral: string;
};

const defaultValues: PartnershipInquiryFields = {
  integration: "",
  brandName: "",
  firstName: "",
  lastName: "",
  email: "",
  goals: "",
  timing: "",
  budget: "",
  referral: "",
};

const PartnershipInquiryForm = () => {
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PartnershipInquiryFields>({ defaultValues });
  const [loading, setLoading] = useState(false);
  const started = useRef(false);

  const noteStarted = () => {
    if (started.current) return;
    started.current = true;
    track("sponsorship_intake_started", { source: "sponsor-partnerships" });
  };

  const send = async (form: PartnershipInquiryFields) => {
    const integration = collaborationTypes.find(
      (item) => item.slug === form.integration,
    );
    if (!integration) return;

    setLoading(true);
    try {
      await sendContactMessage({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        topic: "Sponsorships & Partnerships",
        topicValue: "sponsorship",
        detail: integration.name,
        detailValue: integration.slug,
        routeTo: SPONSORSHIP_INBOX,
        source: "sponsor-partnerships-intake",
        subject: `Brand collaboration inquiry: ${form.brandName} — ${integration.shortName}`,
        message: [
          `Brand/company: ${form.brandName}`,
          `Integration: ${integration.name}`,
          `Desired timing: ${form.timing.trim() || "Not given"}`,
          `Budget range: ${form.budget}`,
          `Heard about us: ${form.referral.trim() || "Not given"}`,
          "",
          "Campaign goals:",
          form.goals,
        ].join("\n"),
      });

      track("sponsorship_intake_submitted", {
        integration: integration.slug,
      });
      toast.custom(() => (
        <SuccessCallout className="!bg-emerald-50 shadow-xl dark:!bg-emerald-950">
          <strong className="block">Inquiry sent!</strong>
          <span className="block font-normal">
            Thanks for reaching out. We&apos;ll reply within about a week.
          </span>
        </SuccessCallout>
      ));
      reset(defaultValues);
      started.current = false;
    } catch (error) {
      toast.custom(
        () => (
          <ErrorCallout className="!bg-red-50 shadow-xl dark:!bg-red-950">
            <strong className="block">Inquiry not sent</strong>
            <span className="block font-normal">
              Please try again. If it still fails, email {SPONSORSHIP_INBOX}{" "}
              directly.
            </span>
            {error instanceof Error && error.message ? (
              <span className="mt-1 block text-sm font-normal">
                Details: {error.message}
              </span>
            ) : null}
          </ErrorCallout>
        ),
        { duration: 6000 },
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <form
        onFocus={noteStarted}
        onSubmit={handleSubmit(send)}
        className="@container space-y-6"
      >
        <div className="grid gap-6 @xl:grid-cols-2">
          <div>
            <Controller
              control={control}
              name="integration"
              rules={{ required: "Choose a format" }}
              render={({ field }) => (
                <DropdownSelect
                  label="What are you interested in?"
                  variant="field"
                  required
                  value={field.value}
                  options={[
                    ...(field.value
                      ? []
                      : [{ label: "Choose a format", value: "" }]),
                    ...collaborationTypes.map((item) => ({
                      label: item.name,
                      value: item.slug,
                    })),
                  ]}
                  onChange={(value) => {
                    field.onChange(value);
                    track("sponsorship_integration_selected", {
                      integration: value,
                    });
                  }}
                />
              )}
            />
            <FieldError>{errors.integration?.message}</FieldError>
          </div>

          <div>
            <Controller
              control={control}
              name="budget"
              rules={{ required: "Choose a budget range" }}
              render={({ field }) => (
                <DropdownSelect
                  label="Budget range"
                  variant="field"
                  required
                  value={field.value}
                  options={[
                    ...(field.value
                      ? []
                      : [{ label: "Choose a range", value: "" }]),
                    ...budgetRanges.map((range) => ({
                      label: range,
                      value: range,
                    })),
                  ]}
                  onChange={field.onChange}
                />
              )}
            />
            <FieldError>{errors.budget?.message}</FieldError>
          </div>

          <Input
            label="Desired timing"
            placeholder="Next quarter, or still flexible"
            {...register("timing")}
          />
          <Input
            label="How did you hear about us?"
            placeholder="The news, Instagram, a friend"
            {...register("referral")}
          />
        </div>

        <div className="space-y-6 border-t border-black/10 pt-6 dark:border-white/10">
          <div className="grid gap-6 @xl:grid-cols-2">
            <div>
              <Input
                label="First name"
                placeholder="Ryan"
                required
                error={Boolean(errors.firstName)}
                {...register("firstName", { required: "Enter a first name" })}
              />
              <FieldError>{errors.firstName?.message}</FieldError>
            </div>
            <div>
              <Input
                label="Last name"
                placeholder="Smith"
                required
                error={Boolean(errors.lastName)}
                {...register("lastName", { required: "Enter a last name" })}
              />
              <FieldError>{errors.lastName?.message}</FieldError>
            </div>
            <div>
              <Input
                label="Brand or agency"
                placeholder="Ryan & Sons"
                required
                error={Boolean(errors.brandName)}
                {...register("brandName", {
                  required: "Enter the brand or agency name",
                })}
              />
              <FieldError>{errors.brandName?.message}</FieldError>
            </div>
            <div>
              <Input
                label="Work email"
                placeholder="ryan@example.com"
                type="email"
                required
                error={Boolean(errors.email)}
                {...register("email", {
                  required: "Enter a work email",
                  validate: (value) =>
                    validateEmail(value) || "Enter a valid email address",
                })}
              />
              <FieldError>{errors.email?.message}</FieldError>
            </div>
          </div>

          <div>
            <Textarea
              id="sponsorship-goals"
              label="What do you want to accomplish?"
              placeholder="The goal, the audience or city you care about, and anything already planned. A rough idea is plenty."
              rows={5}
              required
              aria-invalid={Boolean(errors.goals) || undefined}
              {...register("goals", {
                required: "Tell us what you want to accomplish",
              })}
            />
            <FieldError>{errors.goals?.message}</FieldError>
          </div>

          <div className="space-y-3">
            <RequiredFieldsNote>Required</RequiredFieldsNote>
            <FormActions>
              <Button
                type="button"
                variant="secondary"
                size="md"
                className="w-full max-sm:order-last sm:mr-auto sm:w-auto"
                disabled={loading}
                onClick={() => reset(defaultValues)}
              >
                Clear form
              </Button>
              <Button
                type="submit"
                size="md"
                className="w-full sm:w-auto sm:min-w-[220px]"
                aria-label="Send collaboration inquiry"
                leftIcon={<Send />}
                disabled={loading}
                loading={loading}
                loadingText="Sending inquiry..."
              >
                <span aria-hidden className="sm:hidden">
                  Send inquiry
                </span>
                <span aria-hidden className="hidden sm:inline">
                  Send collaboration inquiry
                </span>
              </Button>
            </FormActions>
          </div>
        </div>
      </form>
    </>
  );
};

export { PartnershipInquiryForm };
