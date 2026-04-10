import { useState } from 'react';
import { useNavigate, Link } from 'react-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { saveEvent } from '../lib/storage';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { ArrowLeft, Save, Lock } from 'lucide-react';
import { toast } from 'sonner';

// ─── Enum Definitions (per Business Logic Spec) ────────────────────────────

const EVENT_CATEGORIES = [
  {
    value: 'Corporate_Internal',
    label: 'Internal Company Event',
    description: 'Mandatory staff attendance — internal meetings, team building.',
  },
  {
    value: 'VIP_Exclusive',
    label: 'VIP / Invite-Only',
    description: 'Limited guest list, named invitations — galas, product launches.',
  },
  {
    value: 'Academic_Conference',
    label: 'Professional Conference / Seminar',
    description: 'Academic or professional symposiums and workshops.',
  },
  {
    value: 'Networking_Social',
    label: 'Networking / Social Mixer',
    description: 'Open social events, networking dinners — relaxed atmosphere.',
  },
  {
    value: 'Public_Community',
    label: 'Public / Community Event',
    description: 'Open-access community events for everyone.',
  },
] as const;

const TICKET_TYPES = [
  {
    value: 'Premium_Paid',
    label: 'Premium Paid Ticket',
    description: 'High-value ticket — guests are committed because of cost.',
  },
  {
    value: 'Standard_Paid',
    label: 'Standard Paid Ticket',
    description: 'Regular paid ticket.',
  },
  {
    value: 'Deposit_Based',
    label: 'Deposit Required',
    description: 'Guests pay a deposit to hold their spot (refunded at check-in).',
  },
  {
    value: 'Donation_Based',
    label: 'Donation / Pay-as-you-wish',
    description: 'Guests donate freely — many register but may not attend.',
  },
  {
    value: 'Free',
    label: '100% Free',
    description: 'Completely free — highest risk of no-shows.',
  },
] as const;

const REGISTRATION_MODELS = [
  {
    value: 'Application_Based',
    label: 'Application & Approval',
    description: 'Guests submit applications; organizer approves — for bootcamps, hackathons.',
  },
  {
    value: 'Strict_Pre_Reg',
    label: 'Mandatory Pre-registration',
    description: 'Must register before the event with full details.',
  },
  {
    value: 'Simple_RSVP',
    label: 'Simple RSVP',
    description: 'Quick sign-up with just name and email.',
  },
  {
    value: 'Walk_Ins_Allowed',
    label: 'Walk-ins Allowed',
    description: 'Guests can register at the door on the day.',
  },
] as const;

type CategoryValue = (typeof EVENT_CATEGORIES)[number]['value'];
type TicketTypeValue = (typeof TICKET_TYPES)[number]['value'];
type RegistrationModelValue = (typeof REGISTRATION_MODELS)[number]['value'];

// ─── Zod Schema ──────────────────────────────────────────────────────────────

const baseError = (msg: string) => ({ message: msg });

const requiredString = (msg: string) =>
  z.string(baseError(msg))
    .trim()
    .min(1, msg);

const positiveInt = (requiredMsg: string) =>
  z.string(baseError(requiredMsg))
    .trim()
    .min(1, requiredMsg)
    .regex(/^\d+$/, 'Must be a whole number — no decimals or letters')
    .refine((val) => parseInt(val, 10) > 0, 'Must be greater than 0');

const positiveDecimal = (requiredMsg: string, formatMsg: string) =>
  z.string(baseError(requiredMsg))
    .trim()
    .min(1, requiredMsg)
    .regex(/^\d+(\.\d{0,2})?$/, formatMsg)
    .refine((val) => parseFloat(val) > 0, 'Must be greater than 0');

const schema = z.object({
  name: requiredString('Event name is required'),
  date: requiredString('Event date is required'),
  headcountLimit: positiveInt('Headcount is required'),
  maxBudget: positiveDecimal(
    'Budget is required',
    'Must be a valid amount (e.g. 5000 or 5000.00)'
  ),
  basePricePerMeal: positiveDecimal(
    'Meal price is required',
    'Must be a valid price (e.g. 25 or 25.50)'
  ),
  category: z.enum(
    ['Corporate_Internal', 'VIP_Exclusive', 'Academic_Conference', 'Networking_Social', 'Public_Community'] as const,
    baseError('Please select a category')
  ),
  ticketType: z.enum(
    ['Premium_Paid', 'Standard_Paid', 'Deposit_Based', 'Donation_Based', 'Free'] as const,
    baseError('Please select a ticket type')
  ),
  registrationModel: z.enum(
    ['Application_Based', 'Strict_Pre_Reg', 'Simple_RSVP', 'Walk_Ins_Allowed'] as const,
    baseError('Please select a registration model')
  ),
});

type FormValues = z.infer<typeof schema>;

// ─── Key Helpers ─────────────────────────────────────────────────────────────

const blockNonNumeric = (e: React.KeyboardEvent<HTMLInputElement>) => {
  const allowed = ['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
  if (!allowed.includes(e.key) && !/^\d$/.test(e.key)) {
    e.preventDefault();
  }
};

const blockNonDecimal = (e: React.KeyboardEvent<HTMLInputElement>) => {
  const val = (e.target as HTMLInputElement).value;
  const allowed = ['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
  if (!allowed.includes(e.key) && !/^[\d.]$/.test(e.key)) {
    e.preventDefault();
  }
  if (e.key === '.' && val.includes('.')) {
    e.preventDefault();
  }
};

// ─── Component ───────────────────────────────────────────────────────────────

export function CreateEvent() {
  const navigate = useNavigate();
  const [classifiersLocked, setClassifiersLocked] = useState(false);

  const {
    handleSubmit,
    control,
    formState: { errors, isValid },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onChange', // Validate instantly as you type
    defaultValues: {
      name: '',
      date: '',
      headcountLimit: '',
      maxBudget: '',
      basePricePerMeal: '',
      category: 'Academic_Conference',
      ticketType: 'Free',
      registrationModel: 'Simple_RSVP',
    },
  });

  const onSubmit = (data: FormValues) => {
    const eventId = `evt_${Date.now()}`;
    const rsvpUrl = `${window.location.origin}/rsvp/${eventId}`;

    saveEvent({
      id: eventId,
      name: data.name,
      date: data.date,
      headcountLimit: parseInt(data.headcountLimit, 10),
      maxBudget: parseFloat(data.maxBudget),
      basePricePerMeal: parseFloat(data.basePricePerMeal),
      category: data.category,
      ticketType: data.ticketType,
      registrationModel: data.registrationModel,
      createdAt: new Date().toISOString(),
      rsvpUrl,
    });

    setClassifiersLocked(true);
    toast.success('Event created successfully!');
    navigate(`/event/${eventId}`);
  };

  const getCategoryLabel = (v: CategoryValue) =>
    EVENT_CATEGORIES.find((c) => c.value === v)?.label ?? v;
  const getTicketLabel = (v: TicketTypeValue) =>
    TICKET_TYPES.find((t) => t.value === v)?.label ?? v;
  const getRegLabel = (v: RegistrationModelValue) =>
    REGISTRATION_MODELS.find((r) => r.value === v)?.label ?? v;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Link to="/">
            <Button variant="ghost" className="mb-2">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
          <h1 className="text-3xl font-bold text-blue-600">Create New Event</h1>
          <p className="text-gray-600 mt-1">Stage 1: Event Initialization</p>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <Card>
            <CardHeader>
              <CardTitle>Event Details</CardTitle>
              <CardDescription>
                Configure your event parameters for AI optimization
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">

              {/* ── Section 1: Baseline Parameters ────────────────────── */}
              <div>
                <h3 className="font-semibold text-sm uppercase tracking-wide text-gray-500 mb-4">
                  Baseline Parameters
                </h3>

                <div className="grid gap-6 md:grid-cols-2">
                  {/* Event Name */}
                  <div className="space-y-1.5">
                    <Label htmlFor="name">
                      Event Name <span className="text-red-500">*</span>
                    </Label>
                    <Controller
                      name="name"
                      control={control}
                      render={({ field: { value, onChange, onBlur } }) => (
                        <Input
                          id="name"
                          placeholder="e.g., Tech Conference 2026"
                          value={value}
                          onBlur={onBlur}
                          onChange={(e) => {
                            const typedValue = typeof e === 'string' ? e : e?.target?.value;
                            onChange(typedValue || '');
                          }}
                          aria-invalid={!!errors.name}
                          className={errors.name ? 'border-red-400 focus-visible:ring-red-300' : ''}
                        />
                      )}
                    />
                    {errors.name && (
                      <p className="text-xs text-red-500">⚠ {errors.name.message}</p>
                    )}
                  </div>

                  {/* Event Date */}
                  <div className="space-y-1.5">
                    <Label htmlFor="date">
                      Event Date <span className="text-red-500">*</span>
                    </Label>
                    <Controller
                      name="date"
                      control={control}
                      render={({ field: { value, onChange, onBlur } }) => (
                        <Input
                          id="date"
                          type="date"
                          value={value}
                          onBlur={onBlur}
                          onChange={(e) => {
                            const typedValue = typeof e === 'string' ? e : e?.target?.value;
                            onChange(typedValue || '');
                          }}
                          aria-invalid={!!errors.date}
                          className={errors.date ? 'border-red-400 focus-visible:ring-red-300' : ''}
                        />
                      )}
                    />
                    {errors.date && (
                      <p className="text-xs text-red-500">⚠ {errors.date.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid gap-6 md:grid-cols-3 mt-6">
                  {/* Expected Headcount */}
                  <div className="space-y-1.5">
                    <Label htmlFor="headcount">
                      Expected Headcount <span className="text-red-500">*</span>
                    </Label>
                    <Controller
                      name="headcountLimit"
                      control={control}
                      render={({ field: { value, onChange, onBlur } }) => (
                        <Input
                          id="headcount"
                          placeholder="100"
                          inputMode="numeric"
                          onKeyDown={blockNonNumeric}
                          value={value}
                          onBlur={onBlur}
                          onChange={(e) => {
                            const typedValue = typeof e === 'string' ? e : e?.target?.value;
                            onChange(typedValue || '');
                          }}
                          aria-invalid={!!errors.headcountLimit}
                          className={errors.headcountLimit ? 'border-red-400 focus-visible:ring-red-300' : ''}
                        />
                      )}
                    />
                    {errors.headcountLimit && (
                      <p className="text-xs text-red-500">⚠ {errors.headcountLimit.message}</p>
                    )}
                  </div>

                  {/* Total Budget */}
                  <div className="space-y-1.5">
                    <Label htmlFor="budget">
                      Total Budget ($) <span className="text-red-500">*</span>
                    </Label>
                    <Controller
                      name="maxBudget"
                      control={control}
                      render={({ field: { value, onChange, onBlur } }) => (
                        <Input
                          id="budget"
                          placeholder="5000.00"
                          inputMode="decimal"
                          onKeyDown={blockNonDecimal}
                          value={value}
                          onBlur={onBlur}
                          onChange={(e) => {
                            const typedValue = typeof e === 'string' ? e : e?.target?.value;
                            onChange(typedValue || '');
                          }}
                          aria-invalid={!!errors.maxBudget}
                          className={errors.maxBudget ? 'border-red-400 focus-visible:ring-red-300' : ''}
                        />
                      )}
                    />
                    {errors.maxBudget && (
                      <p className="text-xs text-red-500">⚠ {errors.maxBudget.message}</p>
                    )}
                  </div>

                  {/* Base Meal Price */}
                  <div className="space-y-1.5">
                    <Label htmlFor="mealPrice">
                      Base Meal Price ($) <span className="text-red-500">*</span>
                    </Label>
                    <Controller
                      name="basePricePerMeal"
                      control={control}
                      render={({ field: { value, onChange, onBlur } }) => (
                        <Input
                          id="mealPrice"
                          placeholder="25.00"
                          inputMode="decimal"
                          onKeyDown={blockNonDecimal}
                          value={value}
                          onBlur={onBlur}
                          onChange={(e) => {
                            const typedValue = typeof e === 'string' ? e : e?.target?.value;
                            onChange(typedValue || '');
                          }}
                          aria-invalid={!!errors.basePricePerMeal}
                          className={errors.basePricePerMeal ? 'border-red-400 focus-visible:ring-red-300' : ''}
                        />
                      )}
                    />
                    {errors.basePricePerMeal && (
                      <p className="text-xs text-red-500">⚠ {errors.basePricePerMeal.message}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* ── Divider ─────────────────────────────────────────────── */}
              <div className="border-t border-gray-100" />

              {/* ── Section 2: Barrier-to-Entry Classifiers ─────────────── */}
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-sm uppercase tracking-wide text-gray-500">
                    Barrier-to-Entry Classifiers
                  </h3>
                  {classifiersLocked && (
                    <span className="inline-flex items-center gap-1 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
                      <Lock className="h-3 w-3" />
                      Locked — cannot be changed after creation
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500 mb-5">
                  These 3 fields drive the AI attrition algorithm. They are permanent once the
                  event is saved.
                </p>

                <div className="grid gap-6 md:grid-cols-3">
                  {/* Event Category */}
                  <div className="space-y-1.5">
                    <Label htmlFor="category">
                      Event Category <span className="text-red-500">*</span>
                    </Label>
                    <Controller
                      name="category"
                      control={control}
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={classifiersLocked}
                        >
                          <SelectTrigger
                            id="category"
                            className={errors.category ? 'border-red-400' : ''}
                          >
                            <SelectValue>
                              {field.value
                                ? getCategoryLabel(field.value as CategoryValue)
                                : 'Select category'}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {EVENT_CATEGORIES.map((opt) => (
                              <SelectItem key={opt.value} value={opt.value}>
                                <div className="flex flex-col py-0.5 max-w-xs">
                                  <span className="font-medium text-sm leading-tight">
                                    {opt.label}
                                  </span>
                                  <span className="text-xs text-gray-500 mt-0.5 leading-snug">
                                    {opt.description}
                                  </span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors.category && (
                      <p className="text-xs text-red-500">⚠ {errors.category.message}</p>
                    )}
                  </div>

                  {/* Ticket Type */}
                  <div className="space-y-1.5">
                    <Label htmlFor="ticketType">
                      Ticket Type <span className="text-red-500">*</span>
                    </Label>
                    <Controller
                      name="ticketType"
                      control={control}
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={classifiersLocked}
                        >
                          <SelectTrigger
                            id="ticketType"
                            className={errors.ticketType ? 'border-red-400' : ''}
                          >
                            <SelectValue>
                              {field.value
                                ? getTicketLabel(field.value as TicketTypeValue)
                                : 'Select ticket type'}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {TICKET_TYPES.map((opt) => (
                              <SelectItem key={opt.value} value={opt.value}>
                                <div className="flex flex-col py-0.5 max-w-xs">
                                  <span className="font-medium text-sm leading-tight">
                                    {opt.label}
                                  </span>
                                  <span className="text-xs text-gray-500 mt-0.5 leading-snug">
                                    {opt.description}
                                  </span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors.ticketType && (
                      <p className="text-xs text-red-500">⚠ {errors.ticketType.message}</p>
                    )}
                  </div>

                  {/* Registration Model */}
                  <div className="space-y-1.5">
                    <Label htmlFor="regModel">
                      Registration Model <span className="text-red-500">*</span>
                    </Label>
                    <Controller
                      name="registrationModel"
                      control={control}
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={classifiersLocked}
                        >
                          <SelectTrigger
                            id="regModel"
                            className={errors.registrationModel ? 'border-red-400' : ''}
                          >
                            <SelectValue>
                              {field.value
                                ? getRegLabel(field.value as RegistrationModelValue)
                                : 'Select model'}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {REGISTRATION_MODELS.map((opt) => (
                              <SelectItem key={opt.value} value={opt.value}>
                                <div className="flex flex-col py-0.5 max-w-xs">
                                  <span className="font-medium text-sm leading-tight">
                                    {opt.label}
                                  </span>
                                  <span className="text-xs text-gray-500 mt-0.5 leading-snug">
                                    {opt.description}
                                  </span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors.registrationModel && (
                      <p className="text-xs text-red-500">⚠ {errors.registrationModel.message}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* ── Footer / Submit ──────────────────────────────────────── */}
              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <p className="text-xs text-gray-400">
                  <span className="text-red-500">*</span> All fields are required
                </p>
                <Button
                  type="submit"
                  disabled={!isValid || classifiersLocked}
                  className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save className="mr-2 h-4 w-4" />
                  Create Event &amp; Generate RSVP URL
                </Button>
              </div>

            </CardContent>
          </Card>
        </form>
      </main>
    </div>
  );
}