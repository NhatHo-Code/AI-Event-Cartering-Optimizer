import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getEvents, Event } from '../lib/storage';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Plus, Calendar, Users, DollarSign } from 'lucide-react';

export function AdminDashboard() {
  const [events, setEvents] = useState<Event[]>([]);

  useEffect(() => {
    setEvents(getEvents());
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-blue-600">AI Event Catering Optimizer</h1>
              <p className="text-gray-600 mt-1">Optimize budgets, predict no-shows, manage allergies</p>
            </div>
            <Link to="/create-event">
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Plus className="mr-2 h-4 w-4" />
                Create New Event
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {events.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent className="pt-6">
              <div className="mb-6">
                <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                  <Calendar className="h-8 w-8 text-blue-600" />
                </div>
                <h2 className="text-xl mb-2">No Events Yet</h2>
                <p className="text-gray-600 mb-6">
                  Get started by creating your first event to optimize catering.
                </p>
                <Link to="/create-event">
                  <Button className="bg-blue-600 hover:bg-blue-700">
                    <Plus className="mr-2 h-4 w-4" />
                    Create Your First Event
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-gray-900">Your Events</h2>
              <p className="text-gray-600">Manage and track all your catering events</p>
            </div>
            
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {events.map(event => (
                <Link key={event.id} to={`/event/${event.id}`}>
                  <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                    <CardHeader>
                      <div className="flex items-start justify-between mb-2">
                        <CardTitle className="text-lg">{event.name}</CardTitle>
                        <Badge variant="outline" className="capitalize">
                          {event.category}
                        </Badge>
                      </div>
                      <CardDescription>
                        {new Date(event.date).toLocaleDateString('en-US', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-600 flex items-center">
                            <Users className="h-4 w-4 mr-2" />
                            Headcount
                          </span>
                          <span className="font-semibold">{event.headcountLimit}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-600 flex items-center">
                            <DollarSign className="h-4 w-4 mr-2" />
                            Max Budget
                          </span>
                          <span className="font-semibold">${event.maxBudget.toLocaleString()}</span>
                        </div>
                        <div className="flex gap-2 mt-4">
                          <Badge variant={event.ticketType === 'Free' ? 'secondary' : 'default'} className="text-xs">
                            {event.ticketType.replace(/_/g, ' ')}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {event.registrationModel.replace(/_/g, ' ')}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}