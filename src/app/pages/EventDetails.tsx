import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router';
import { getEventById, getRSVPsByEventId, Event, RSVP, saveFeedback, getFeedbackByEventId, PostEventFeedback } from '../lib/storage';
import { generateAIRecommendation, generateVendorPO, AIRecommendation } from '../lib/ai-engine';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import { Slider } from '../components/ui/slider';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Separator } from '../components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Alert, AlertDescription } from '../components/ui/alert';
import { 
  ArrowLeft, Copy, Users, DollarSign, Calendar, Download, 
  AlertTriangle, CheckCircle2, Brain, TrendingDown, Share2,
  ClipboardCheck
} from 'lucide-react';
import { toast } from 'sonner';

export function EventDetails() {
  const { eventId } = useParams<{ eventId: string }>();
  const [event, setEvent] = useState<Event | null>(null);
  const [rsvps, setRSVPs] = useState<RSVP[]>([]);
  const [aiRecommendation, setAIRecommendation] = useState<AIRecommendation | null>(null);
  const [earOverride, setEarOverride] = useState<number | null>(null); // null = use AI-computed EAR
  const [feedback, setFeedback] = useState<PostEventFeedback | null>(null);
  const [feedbackForm, setFeedbackForm] = useState({
    actualWasteStandard: '',
    shortageSpecialMeals: ''
  });

  useEffect(() => {
    if (eventId) {
      const foundEvent = getEventById(eventId);
      setEvent(foundEvent);
      
      if (foundEvent) {
        const eventRSVPs = getRSVPsByEventId(eventId);
        setRSVPs(eventRSVPs);
        
        const confirmedCount = eventRSVPs.filter(r => r.attendance === 'yes').length;
        if (confirmedCount > 0) {
          const recommendation = generateAIRecommendation(foundEvent, eventRSVPs);
          setAIRecommendation(recommendation);
        }

        const existingFeedback = getFeedbackByEventId(eventId);
        setFeedback(existingFeedback);
      }
    }
  }, [eventId]);

  const copyRSVPLink = () => {
    if (event) {
      // Fallback method for clipboard (doesn't require Clipboard API permissions)
      const textArea = document.createElement('textarea');
      textArea.value = event.rsvpUrl;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
        toast.success('RSVP link copied to clipboard!');
      } catch (err) {
        toast.error('Failed to copy link. Please copy manually.');
      }
      document.body.removeChild(textArea);
    }
  };

  const downloadVendorPO = () => {
    if (event && aiRecommendation) {
      // Zero-Variance Preservation: EAR override only affects standard meals.
      // Special meals (vegetarian, vegan, halal + medical allergies) are always kept at 100%.
      const effectiveEAR = earOverride !== null ? earOverride / 100 : aiRecommendation.noShowRate;
      const adjustedRecommendation = {
        ...aiRecommendation,
        standardMeals: Math.ceil(dietaryCounts.standard * (1 - effectiveEAR)),
        // Special meals preserved at full count regardless of EAR
        vegetarianMeals: aiRecommendation.vegetarianMeals,
        veganMeals: aiRecommendation.veganMeals,
        noBeefPorkMeals: aiRecommendation.noBeefPorkMeals,
      };
      
      adjustedRecommendation.totalCost = 
        (adjustedRecommendation.standardMeals + 
         adjustedRecommendation.vegetarianMeals + 
         adjustedRecommendation.veganMeals + 
         adjustedRecommendation.noBeefPorkMeals) * event.basePricePerMeal;

      const poContent = generateVendorPO(event, adjustedRecommendation);
      const blob = new Blob([poContent], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `PO_${event.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Vendor PO downloaded successfully!');
    }
  };

  const submitFeedback = () => {
    if (!eventId || !feedbackForm.actualWasteStandard || !feedbackForm.shortageSpecialMeals) {
      toast.error('Please fill in all feedback fields');
      return;
    }

    const newFeedback: PostEventFeedback = {
      eventId,
      actualWasteStandard: parseInt(feedbackForm.actualWasteStandard),
      shortageSpecialMeals: parseInt(feedbackForm.shortageSpecialMeals),
      submittedAt: new Date().toISOString()
    };

    saveFeedback(newFeedback);
    setFeedback(newFeedback);
    toast.success('Feedback submitted! This will help improve AI predictions.');
  };

  if (!event) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white flex items-center justify-center">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-gray-600">Event not found</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const confirmedRSVPs = rsvps.filter(r => r.attendance === 'yes');
  const progressPercentage = (confirmedRSVPs.length / event.headcountLimit) * 100;

  const dietaryCounts = {
    standard: confirmedRSVPs.filter(r => r.dietaryOption === 'standard').length,
    vegetarian: confirmedRSVPs.filter(r => r.dietaryOption === 'vegetarian').length,
    vegan: confirmedRSVPs.filter(r => r.dietaryOption === 'vegan').length,
    noBeefPork: confirmedRSVPs.filter(r => r.dietaryOption === 'no-beef-pork').length,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Link to="/">
            <Button variant="ghost" className="mb-2">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-blue-600">{event.name}</h1>
              <p className="text-gray-600 mt-1">
                {new Date(event.date).toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </p>
            </div>
            <div className="flex gap-2">
              <Badge variant="outline" className="capitalize">{event.category}</Badge>
              <Badge variant={event.ticketType === 'Free' ? 'secondary' : 'default'}>
                {event.ticketType.replace(/_/g, ' ')}
              </Badge>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="ai-insights">AI Insights</TabsTrigger>
            <TabsTrigger value="export">Export PO</TabsTrigger>
            <TabsTrigger value="feedback">Post-Event Feedback</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* RSVP Link */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Share2 className="mr-2 h-5 w-5" />
                  RSVP Link
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Input value={event.rsvpUrl} readOnly className="font-mono text-sm" />
                  <Button onClick={copyRSVPLink} variant="outline">
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Real-time Progress */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Users className="mr-2 h-5 w-5" />
                  Real-time RSVP Progress
                </CardTitle>
                <CardDescription>Stage 2: Dynamic Data Collection</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Confirmed Attendees</span>
                    <span className="font-semibold">
                      {confirmedRSVPs.length} / {event.headcountLimit}
                    </span>
                  </div>
                  <Progress value={progressPercentage} className="h-3" />
                  <p className="text-xs text-gray-600">
                    {progressPercentage.toFixed(1)}% capacity
                  </p>
                </div>

                <Separator />

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-gray-600">Standard</p>
                    <p className="text-2xl font-bold">{dietaryCounts.standard}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-600">Vegetarian</p>
                    <p className="text-2xl font-bold">{dietaryCounts.vegetarian}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-600">Vegan</p>
                    <p className="text-2xl font-bold">{dietaryCounts.vegan}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-600">No Beef/Pork</p>
                    <p className="text-2xl font-bold">{dietaryCounts.noBeefPork}</p>
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <p className="text-sm font-semibold">Recent RSVPs</p>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {rsvps.slice(-5).reverse().map(rsvp => (
                      <div key={rsvp.id} className="flex items-center justify-between text-sm p-2 bg-gray-50 rounded">
                        <span>{rsvp.name}</span>
                        <Badge variant={rsvp.attendance === 'yes' ? 'default' : 'secondary'} className="text-xs">
                          {rsvp.attendance === 'yes' ? 'Attending' : 'Not Attending'}
                        </Badge>
                      </div>
                    ))}
                    {rsvps.length === 0 && (
                      <p className="text-sm text-gray-500 text-center py-4">No RSVPs yet</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Event Budget Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <DollarSign className="mr-2 h-5 w-5" />
                  Budget Information
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-3">
                <div>
                  <p className="text-sm text-gray-600">Max Budget</p>
                  <p className="text-2xl font-bold">${event.maxBudget.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Price per Meal</p>
                  <p className="text-2xl font-bold">${event.basePricePerMeal}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Full Cost (100%)</p>
                  <p className="text-2xl font-bold">
                    ${(confirmedRSVPs.length * event.basePricePerMeal).toLocaleString()}
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* AI Insights Tab */}
          <TabsContent value="ai-insights" className="space-y-6">
            {aiRecommendation ? (
              <>
                <Card className="border-blue-200 bg-blue-50">
                  <CardHeader>
                    <CardTitle className="flex items-center text-blue-700">
                      <Brain className="mr-2 h-5 w-5" />
                      AI Processing & Smart Insights
                    </CardTitle>
                    <CardDescription>Stage 3: Intelligent Analysis</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* No-Show Prediction */}
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <TrendingDown className="h-5 w-5 text-blue-600" />
                        <h3 className="font-semibold">No-Show Prediction</h3>
                      </div>
                      <Alert>
                        <AlertDescription>
                          <p className="font-semibold text-lg mb-2">
                            Predicted No-Show Rate: {(aiRecommendation.noShowRate * 100).toFixed(0)}%
                          </p>
                          <p className="text-sm text-gray-700">{aiRecommendation.justification}</p>
                        </AlertDescription>
                      </Alert>
                    </div>

                    {/* AI Meal Recommendations */}
                    <div>
                      <h3 className="font-semibold mb-3">AI Meal Recommendations</h3>
                      <div className="grid gap-3 md:grid-cols-2">
                        <div className="p-4 bg-white rounded-lg border">
                          <p className="text-sm text-gray-600 mb-1">Standard Meals</p>
                          <p className="text-3xl font-bold text-blue-600">
                            {aiRecommendation.standardMeals}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            (Reduced from {dietaryCounts.standard})
                          </p>
                        </div>
                        <div className="p-4 bg-white rounded-lg border">
                          <p className="text-sm text-gray-600 mb-1">Vegetarian Meals</p>
                          <p className="text-3xl font-bold text-green-600">
                            {aiRecommendation.vegetarianMeals}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            (100% kept)
                          </p>
                        </div>
                        <div className="p-4 bg-white rounded-lg border">
                          <p className="text-sm text-gray-600 mb-1">Vegan Meals</p>
                          <p className="text-3xl font-bold text-green-600">
                            {aiRecommendation.veganMeals}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            (100% kept)
                          </p>
                        </div>
                        <div className="p-4 bg-white rounded-lg border">
                          <p className="text-sm text-gray-600 mb-1">No Beef/Pork Meals</p>
                          <p className="text-3xl font-bold text-green-600">
                            {aiRecommendation.noBeefPorkMeals}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            (100% kept)
                          </p>
                        </div>
                      </div>
                      <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                        <p className="text-sm text-gray-600">Estimated Cost</p>
                        <p className="text-3xl font-bold text-green-700">
                          ${aiRecommendation.totalCost.toLocaleString()}
                        </p>
                        <p className="text-xs text-gray-600 mt-1">
                          Savings: ${((confirmedRSVPs.length * event.basePricePerMeal) - aiRecommendation.totalCost).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {/* Allergy Insights */}
                    {aiRecommendation.allergyInsights.length > 0 && (
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          <AlertTriangle className="h-5 w-5 text-amber-600" />
                          <h3 className="font-semibold">NLP Allergy Analysis</h3>
                        </div>
                        <div className="space-y-2">
                          {aiRecommendation.allergyInsights.map((insight, idx) => (
                            <div 
                              key={idx}
                              className={`p-3 rounded-lg border ${
                                insight.severity === 'red-alert' 
                                  ? 'bg-red-50 border-red-300' 
                                  : 'bg-amber-50 border-amber-300'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-semibold capitalize">
                                  {insight.severity === 'red-alert' ? '🚨' : '⚠️'} {insight.ingredient}
                                </span>
                                <Badge variant={insight.severity === 'red-alert' ? 'destructive' : 'secondary'}>
                                  {insight.count} person{insight.count > 1 ? 's' : ''}
                                </Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Kitchen Instructions */}
                    {aiRecommendation.kitchenInstructions.length > 0 && (
                      <div>
                        <h3 className="font-semibold mb-3">Actionable Kitchen Instructions</h3>
                        <div className="space-y-2 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                          {aiRecommendation.kitchenInstructions.map((instruction, idx) => (
                            <p key={idx} className="text-sm">
                              {instruction}
                            </p>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card>
                <CardContent className="pt-6 text-center py-12">
                  <Brain className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">
                    AI insights will appear once you receive RSVPs
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Export PO Tab */}
          <TabsContent value="export" className="space-y-6">
            {aiRecommendation ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Download className="mr-2 h-5 w-5" />
                    Execution & Vendor Handoff
                  </CardTitle>
                  <CardDescription>Stage 4: Manual Override & Export</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Manual Override Slider */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="font-semibold">Manual EAR Override</Label>
                        <p className="text-xs text-gray-500 mt-0.5">
                          AI computed: {(aiRecommendation.noShowRate * 100).toFixed(0)}% expected attrition
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-2xl font-bold text-blue-600">
                          {earOverride !== null ? earOverride : (aiRecommendation.noShowRate * 100).toFixed(0)}%
                        </span>
                        {earOverride !== null && (
                          <button
                            onClick={() => setEarOverride(null)}
                            className="block text-xs text-gray-400 hover:text-gray-600 mt-0.5 ml-auto"
                          >
                            Reset to AI
                          </button>
                        )}
                      </div>
                    </div>
                    <Slider
                      value={[earOverride !== null ? earOverride : Math.round(aiRecommendation.noShowRate * 100)]}
                      onValueChange={(value) => setEarOverride(value[0])}
                      min={0}
                      max={50}
                      step={1}
                      className="w-full"
                    />
                    <p className="text-sm text-gray-600">
                      Drag to override the Expected Attrition Rate (0% – 50%). Only standard meals are reduced — special dietary meals are always preserved at 100%.
                    </p>
                  </div>

                  <Separator />

                  {/* Adjusted Quantities — Zero-Variance Preservation applied */}
                  <div>
                    <h3 className="font-semibold mb-3">Final Order Quantities</h3>
                    {(() => {
                      const effectiveEAR = earOverride !== null ? earOverride / 100 : aiRecommendation.noShowRate;
                      const finalStandard = Math.ceil(dietaryCounts.standard * (1 - effectiveEAR));
                      return (
                        <div className="grid gap-3 md:grid-cols-2">
                          <div className="p-4 bg-gray-50 rounded-lg">
                            <p className="text-sm text-gray-600">Standard</p>
                            <p className="text-2xl font-bold">{finalStandard}</p>
                            <p className="text-xs text-gray-400 mt-1">
                              Reduced by EAR ({(effectiveEAR * 100).toFixed(0)}%)
                            </p>
                          </div>
                          <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                            <p className="text-sm text-gray-600">Vegetarian</p>
                            <p className="text-2xl font-bold">{aiRecommendation.vegetarianMeals}</p>
                            <p className="text-xs text-green-600 mt-1">100% preserved</p>
                          </div>
                          <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                            <p className="text-sm text-gray-600">Vegan</p>
                            <p className="text-2xl font-bold">{aiRecommendation.veganMeals}</p>
                            <p className="text-xs text-green-600 mt-1">100% preserved</p>
                          </div>
                          <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                            <p className="text-sm text-gray-600">Halal / No Beef/Pork</p>
                            <p className="text-2xl font-bold">{aiRecommendation.noBeefPorkMeals}</p>
                            <p className="text-xs text-green-600 mt-1">100% preserved</p>
                          </div>
                        </div>
                      );
                    })()}
                    <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      {(() => {
                        const effectiveEAR = earOverride !== null ? earOverride / 100 : aiRecommendation.noShowRate;
                        const finalStandard = Math.ceil(dietaryCounts.standard * (1 - effectiveEAR));
                        const totalCost = (
                          finalStandard +
                          aiRecommendation.vegetarianMeals +
                          aiRecommendation.veganMeals +
                          aiRecommendation.noBeefPorkMeals
                        ) * event.basePricePerMeal;
                        return (
                          <>
                            <p className="text-sm text-gray-600">Total Cost (EAR applied to standard only)</p>
                            <p className="text-3xl font-bold text-blue-700">${totalCost.toLocaleString()}</p>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  <Separator />

                  {/* Export Button */}
                  <div className="text-center">
                    <Button 
                      onClick={downloadVendorPO} 
                      size="lg"
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Download className="mr-2 h-5 w-5" />
                      Export Vendor-Ready PO (TXT)
                    </Button>
                    <p className="text-sm text-gray-600 mt-2">
                      Download contains meal counts and kitchen instructions
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="pt-6 text-center py-12">
                  <Download className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">
                    Export will be available once you have RSVPs and AI recommendations
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Feedback Tab */}
          <TabsContent value="feedback" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <ClipboardCheck className="mr-2 h-5 w-5" />
                  Post-Event Review
                </CardTitle>
                <CardDescription>Stage 5: Data Feedback for AI Model Improvement</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {feedback ? (
                  <div className="text-center py-8">
                    <CheckCircle2 className="h-16 w-16 text-green-600 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold mb-2">Feedback Submitted</h3>
                    <p className="text-gray-600 mb-4">Thank you for helping improve our AI predictions!</p>
                    <div className="grid gap-4 md:grid-cols-2 max-w-md mx-auto">
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600">Actual Waste (Standard)</p>
                        <p className="text-2xl font-bold">{feedback.actualWasteStandard}</p>
                      </div>
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600">Shortage (Special)</p>
                        <p className="text-2xl font-bold">{feedback.shortageSpecialMeals}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <Alert>
                      <AlertDescription>
                        After your event, please provide feedback to help improve AI predictions for future events.
                      </AlertDescription>
                    </Alert>

                    <div className="grid gap-6 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="waste">Actual Waste (Standard Meals)</Label>
                        <Input
                          id="waste"
                          type="number"
                          placeholder="Number of standard meals wasted"
                          value={feedbackForm.actualWasteStandard}
                          onChange={(e) => setFeedbackForm({ ...feedbackForm, actualWasteStandard: e.target.value })}
                        />
                        <p className="text-xs text-gray-600">
                          How many standard meals were leftover/wasted?
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="shortage">Shortage (Special Meals)</Label>
                        <Input
                          id="shortage"
                          type="number"
                          placeholder="Number of special meals short"
                          value={feedbackForm.shortageSpecialMeals}
                          onChange={(e) => setFeedbackForm({ ...feedbackForm, shortageSpecialMeals: e.target.value })}
                        />
                        <p className="text-xs text-gray-600">
                          How many vegan/vegetarian/no-beef-pork meals ran short?
                        </p>
                      </div>
                    </div>

                    <div className="text-center">
                      <Button onClick={submitFeedback} className="bg-blue-600 hover:bg-blue-700">
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                        Submit Feedback
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}