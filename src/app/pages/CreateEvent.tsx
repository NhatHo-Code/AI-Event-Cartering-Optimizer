import { useState } from 'react';
import { useNavigate } from 'react-router';
import { saveEvent } from '../lib/storage';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { ArrowLeft, Save } from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';

export function CreateEvent() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    date: '',
    headcountLimit: '',
    maxBudget: '',
    basePricePerMeal: '',
    category: 'workshop' as 'hackathon' | 'workshop' | 'party',
    ticketType: 'free' as 'paid' | 'free',
    registrationModel: 'open' as 'open' | 'application'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.date || !formData.headcountLimit || 
        !formData.maxBudget || !formData.basePricePerMeal) {
      toast.error('Please fill in all required fields');
      return;
    }

    const eventId = `evt_${Date.now()}`;
    const rsvpUrl = `${window.location.origin}/rsvp/${eventId}`;

    const event = {
      id: eventId,
      name: formData.name,
      date: formData.date,
      headcountLimit: parseInt(formData.headcountLimit),
      maxBudget: parseFloat(formData.maxBudget),
      basePricePerMeal: parseFloat(formData.basePricePerMeal),
      category: formData.category,
      ticketType: formData.ticketType,
      registrationModel: formData.registrationModel,
      createdAt: new Date().toISOString(),
      rsvpUrl
    };

    saveEvent(event);
    toast.success('Event created successfully!');
    navigate(`/event/${eventId}`);
  };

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
        <form onSubmit={handleSubmit}>
          <Card>
            <CardHeader>
              <CardTitle>Event Details</CardTitle>
              <CardDescription>Configure your event parameters for AI optimization</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Basic Info */}
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">Event Name *</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Tech Conference 2026"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date">Event Date *</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                  />
                </div>
              </div>

              {/* Budget Info */}
              <div className="grid gap-6 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="headcount">Headcount Limit *</Label>
                  <Input
                    id="headcount"
                    type="number"
                    placeholder="100"
                    value={formData.headcountLimit}
                    onChange={(e) => setFormData({ ...formData, headcountLimit: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="budget">Max Budget ($) *</Label>
                  <Input
                    id="budget"
                    type="number"
                    step="0.01"
                    placeholder="5000"
                    value={formData.maxBudget}
                    onChange={(e) => setFormData({ ...formData, maxBudget: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="mealPrice">Price per Meal ($) *</Label>
                  <Input
                    id="mealPrice"
                    type="number"
                    step="0.01"
                    placeholder="25"
                    value={formData.basePricePerMeal}
                    onChange={(e) => setFormData({ ...formData, basePricePerMeal: e.target.value })}
                    required
                  />
                </div>
              </div>

              {/* Event Classification */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Event Classification</h3>
                <p className="text-sm text-gray-600">
                  This helps the AI predict no-show rates more accurately
                </p>

                <div className="grid gap-6 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="category">Category *</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) => setFormData({ ...formData, category: value as any })}
                    >
                      <SelectTrigger id="category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hackathon">Hackathon</SelectItem>
                        <SelectItem value="workshop">Workshop</SelectItem>
                        <SelectItem value="party">Party</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="ticketType">Ticket Type *</Label>
                    <Select
                      value={formData.ticketType}
                      onValueChange={(value) => setFormData({ ...formData, ticketType: value as any })}
                    >
                      <SelectTrigger id="ticketType">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="free">Free</SelectItem>
                        <SelectItem value="paid">Paid</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="regModel">Registration Model *</Label>
                    <Select
                      value={formData.registrationModel}
                      onValueChange={(value) => setFormData({ ...formData, registrationModel: value as any })}
                    >
                      <SelectTrigger id="regModel">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="open">Open</SelectItem>
                        <SelectItem value="application">Application-based</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                  <Save className="mr-2 h-4 w-4" />
                  Create Event & Generate RSVP URL
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </main>
    </div>
  );
}
