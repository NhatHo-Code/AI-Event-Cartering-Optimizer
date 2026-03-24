import { useState, useEffect } from 'react';
import { useParams } from 'react-router';
import { getEventById, saveRSVP } from '../lib/storage';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { Checkbox } from '../components/ui/checkbox';
import { Textarea } from '../components/ui/textarea';
import { Calendar, Check } from 'lucide-react';
import { toast } from 'sonner';

export function RSVPForm() {
  const { eventId } = useParams<{ eventId: string }>();
  const [event, setEvent] = useState<any>(null);
  const [submitted, setSubmitted] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    attendance: 'yes' as 'yes' | 'no',
    dietaryOption: 'standard' as 'standard' | 'vegetarian' | 'vegan' | 'no-beef-pork',
    hasMedicalAllergies: false,
    allergyDetails: ''
  });

  useEffect(() => {
    if (eventId) {
      const foundEvent = getEventById(eventId);
      setEvent(foundEvent);
    }
  }, [eventId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.email) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (formData.hasMedicalAllergies && !formData.allergyDetails.trim()) {
      toast.error('Please specify your medical allergies');
      return;
    }

    const rsvp = {
      id: `rsvp_${Date.now()}`,
      eventId: eventId!,
      ...formData,
      submittedAt: new Date().toISOString()
    };

    saveRSVP(rsvp);
    setSubmitted(true);
    toast.success('RSVP submitted successfully!');
  };

  if (!event) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <p className="text-center text-gray-600">Event not found</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <Check className="h-8 w-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Thank You!</h2>
            <p className="text-gray-600 mb-4">
              Your RSVP for <span className="font-semibold">{event.name}</span> has been submitted successfully.
            </p>
            <p className="text-sm text-gray-500">
              We'll see you on {new Date(event.date).toLocaleDateString()}!
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
            <Calendar className="h-8 w-8 text-blue-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{event.name}</h1>
          <p className="text-gray-600">
            {new Date(event.date).toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <Card>
            <CardHeader>
              <CardTitle>RSVP Form</CardTitle>
              <CardDescription>Stage 2: Dynamic Data Collection</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Basic Info */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name *</Label>
                  <Input
                    id="name"
                    placeholder="Enter your name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>
              </div>

              {/* Attendance */}
              <div className="space-y-3">
                <Label>Will you attend? *</Label>
                <RadioGroup
                  value={formData.attendance}
                  onValueChange={(value) => setFormData({ ...formData, attendance: value as any })}
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="yes" id="yes" />
                    <Label htmlFor="yes" className="font-normal cursor-pointer">
                      Yes, I will attend
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="no" id="no" />
                    <Label htmlFor="no" className="font-normal cursor-pointer">
                      No, I cannot attend
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Dietary Options (only if attending) */}
              {formData.attendance === 'yes' && (
                <>
                  <div className="space-y-3">
                    <Label>Dietary Preference *</Label>
                    <RadioGroup
                      value={formData.dietaryOption}
                      onValueChange={(value) => setFormData({ ...formData, dietaryOption: value as any })}
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="standard" id="standard" />
                        <Label htmlFor="standard" className="font-normal cursor-pointer">
                          Standard
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="vegetarian" id="vegetarian" />
                        <Label htmlFor="vegetarian" className="font-normal cursor-pointer">
                          Vegetarian
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="vegan" id="vegan" />
                        <Label htmlFor="vegan" className="font-normal cursor-pointer">
                          Vegan
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="no-beef-pork" id="no-beef-pork" />
                        <Label htmlFor="no-beef-pork" className="font-normal cursor-pointer">
                          No Beef/Pork
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>

                  {/* Medical Allergies - Conditional Logic */}
                  <div className="space-y-3 p-4 bg-amber-50 rounded-lg border border-amber-200">
                    <div className="flex items-start space-x-2">
                      <Checkbox
                        id="allergies"
                        checked={formData.hasMedicalAllergies}
                        onCheckedChange={(checked) => 
                          setFormData({ 
                            ...formData, 
                            hasMedicalAllergies: checked as boolean,
                            allergyDetails: checked ? formData.allergyDetails : ''
                          })
                        }
                      />
                      <div className="grid gap-1.5 leading-none">
                        <Label htmlFor="allergies" className="cursor-pointer">
                          I have medical allergies
                        </Label>
                        <p className="text-sm text-gray-600">
                          Check this if you have any food allergies we should know about
                        </p>
                      </div>
                    </div>

                    {/* Conditional Text Box */}
                    {formData.hasMedicalAllergies && (
                      <div className="space-y-2 mt-3">
                        <Label htmlFor="allergyDetails">
                          Please specify ingredients (e.g., shrimp, peanuts) *
                        </Label>
                        <Textarea
                          id="allergyDetails"
                          placeholder="List all ingredients you're allergic to..."
                          value={formData.allergyDetails}
                          onChange={(e) => setFormData({ ...formData, allergyDetails: e.target.value })}
                          rows={3}
                          className="bg-white"
                          required
                        />
                        <p className="text-xs text-gray-600">
                          This information will be sent directly to our kitchen staff
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}

              <div className="flex justify-end pt-4">
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                  Submit RSVP
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </div>
    </div>
  );
}
