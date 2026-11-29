import React, { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Lightbulb,
  Mail,
  MapPin,
  Phone,
  PlusCircle,
  Route,
  Send,
  ShieldCheck,
  Trees,
  Waves,
  Wrench,
} from 'lucide-react';
import { db } from '../firebase/config';
import { Navbar } from '../components/Navbar';
import { useToast } from '../context/ToastContext';
import type { StatsSummary } from '../types/civic';

interface HomePageProps {
  onNavigate: (path: string) => void;
  currentPath: string;
}

export function HomePage({ onNavigate, currentPath }: HomePageProps) {
  const { showToast } = useToast();
  const [stats, setStats] = useState<StatsSummary>({
    totalComplaints: 0,
    completedComplaints: 0,
    pendingComplaints: 0,
  });
  const [statsLoaded, setStatsLoaded] = useState(false);

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');

  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'stats', 'summary'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setStats({
            totalComplaints: Number(data.totalComplaints || 0),
            completedComplaints: Number(data.completedComplaints || 0),
            pendingComplaints: Number(data.pendingComplaints || 0),
          });
        }
        setStatsLoaded(true);
      },
      () => {
        setStatsLoaded(true);
      }
    );
    return () => unsub();
  }, []);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim()) || contactMessage.trim().length < 5) {
      showToast('Please enter your name, a valid email address, and your message.', 'warning');
      return;
    }
    showToast('Inquiry received by the CivicConnect helpdesk. We will respond shortly.', 'success');
    setContactName('');
    setContactEmail('');
    setContactMessage('');
  };

  const services = [
    {
      title: 'Damaged Roads and Potholes',
      desc: 'Report hazardous potholes, sunken carriageways, and cracked public pavements.',
      icon: <Route className="h-5 w-5 text-teal-700" />,
      span: 'md:col-span-2',
    },
    {
      title: 'Broken Streetlights',
      desc: 'Flag dark street corridors, flickering lamps, or damaged lighting poles.',
      icon: <Lightbulb className="h-5 w-5 text-teal-700" />,
      span: '',
    },
    {
      title: 'Drainage Problems',
      desc: 'Alert teams to blocked storm drains, street waterlogging, and overflow.',
      icon: <Waves className="h-5 w-5 text-teal-700" />,
      span: '',
    },
    {
      title: 'Damaged Public Infrastructure',
      desc: 'Report broken bus shelters, pedestrian railings, footpaths, and signage.',
      icon: <Building2 className="h-5 w-5 text-teal-700" />,
      span: '',
    },
    {
      title: 'Fallen Trees',
      desc: 'Request immediate clearance for fallen branches or uprooted roadside trees.',
      icon: <Trees className="h-5 w-5 text-teal-700" />,
      span: '',
    },
    {
      title: 'Public Property Maintenance & Other',
      desc: 'Submit maintenance requests for parks, community plazas, and other civic utilities.',
      icon: <Wrench className="h-5 w-5 text-teal-700" />,
      span: 'md:col-span-2',
    },
  ];

  const steps = [
    {
      num: '01',
      title: 'Create Citizen Account',
      desc: 'Register with your full name, email address, and mobile number via Firebase Authentication.',
    },
    {
      num: '02',
      title: 'Submit Issue & Evidence',
      desc: 'Describe the problem, select a category, add the address or GPS coordinates, and upload a photo.',
    },
    {
      num: '03',
      title: 'Municipal Review & Dispatch',
      desc: 'Verified administrators review incoming complaints, add remarks, and assign field teams.',
    },
    {
      num: '04',
      title: 'Track to Resolution',
      desc: 'Follow real-time progress across four stages and read official resolution notes on completion.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar onNavigate={onNavigate} currentPath={currentPath} />

      {/* Hero Section */}
      <section id="home" className="relative overflow-hidden bg-emerald-950 text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20 lg:px-8">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="mb-4 text-xs font-semibold tracking-wider text-teal-300 uppercase">
              Connecting Citizens, Building Better Communities
            </p>
            <h1 className="max-w-xl text-4xl font-extrabold tracking-tight text-white sm:text-5xl text-balance leading-[1.12]">
              Building Better Communities Together
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-emerald-100/90 sm:text-lg">
              Report public issues, track complaint progress and work together to create cleaner,
              safer and better communities.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('/report-complaint')}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-bold text-emerald-950 hover:bg-teal-50 transition-colors cursor-pointer"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Report an Issue</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/track-complaint')}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/50 bg-emerald-900/40 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-900/80 transition-colors cursor-pointer"
              >
                <Route className="h-4 w-4" />
                <span>Track Complaint</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] overflow-hidden rounded-xl border border-emerald-800 bg-emerald-900">
              <img
                src="/src/assets/images/hero_civic_city_1795966269478.jpg"
                alt="Clean modern city avenue with paved streets, lighting, and municipal hall"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/75 via-emerald-950/15 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-emerald-50">
                <span>Public Infrastructure &amp; Municipal Services</span>
                <span>Live Firestore Tracking</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Firestore Platform Statistics */}
      <section className="border-b border-slate-200 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Live Platform Statistics</h2>
              <p className="text-sm text-slate-600">
                Real-time complaint counts synchronized directly from Cloud Firestore.
              </p>
            </div>
            <span className="text-xs font-medium text-slate-500">
              Project: smartpublicissuereporting
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-600">Total Complaints</span>
                <FileText className="h-5 w-5 text-teal-700" />
              </div>
              <div className="mt-3 text-3xl font-extrabold text-slate-900 tabular-nums">
                {statsLoaded ? stats.totalComplaints.toLocaleString('en-IN') : '—'}
              </div>
              <p className="mt-1 text-xs text-slate-500">All civic reports logged in Firestore</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-600">Completed Complaints</span>
                <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              </div>
              <div className="mt-3 text-3xl font-extrabold text-emerald-800 tabular-nums">
                {statsLoaded ? stats.completedComplaints.toLocaleString('en-IN') : '—'}
              </div>
              <p className="mt-1 text-xs text-slate-500">Verified resolutions with official notes</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-600">Pending Complaints</span>
                <Clock className="h-5 w-5 text-amber-700" />
              </div>
              <div className="mt-3 text-3xl font-extrabold text-slate-900 tabular-nums">
                {statsLoaded ? stats.pendingComplaints.toLocaleString('en-IN') : '—'}
              </div>
              <p className="mt-1 text-xs text-slate-500">Submitted, under review, or in progress</p>
            </div>
          </div>
        </div>
      </section>

      {/* About CivicConnect */}
      <section id="about" className="py-16 lg:py-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-5">
            <div className="h-full min-h-[260px] overflow-hidden rounded-xl border border-slate-200 bg-slate-200">
              <img
                src="/src/assets/images/about_civic_center_1795966269450.jpg"
                alt="Municipal Public Service Center courtyard"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="flex flex-col justify-center lg:col-span-7">
            <span className="text-xs font-bold tracking-wider text-teal-700 uppercase">
              About CivicConnect
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Accountable Public Grievance Resolution for Modern Neighborhoods
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              CivicConnect replaces fragmented phone calls and paper complaint registers with a
              structured digital workflow. Citizens document local infrastructure problems with
              location details and photographs, while municipal administrators verify, update, and
              close issues with full transparency.
            </p>
            <div className="mt-8 grid grid-cols-1 gap-6 border-t border-slate-200 pt-6 sm:grid-cols-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Role-Separated Security</h3>
                <p className="mt-1 text-sm text-slate-600">
                  Citizens manage only their own complaints; status transitions and resolution notes
                  are restricted strictly to verified administrators.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Real-Time Visibility</h3>
                <p className="mt-1 text-sm text-slate-600">
                  Every administrative remark and status update reflects immediately on the
                  citizen’s tracking timeline.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y border-slate-200 bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-bold tracking-wider text-teal-700 uppercase">
              How It Works
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Four Steps from Report to Resolution
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <div
                key={step.num}
                className="rounded-xl border border-slate-200 bg-slate-50 p-6"
              >
                <div className="font-mono text-sm font-bold text-teal-700">{step.num}.</div>
                <h3 className="mt-3 text-base font-bold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Our Services */}
      <section id="services" className="py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <span className="text-xs font-bold tracking-wider text-teal-700 uppercase">
                Our Services
              </span>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                Public Issue Categories Covered
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/report-complaint')}
              className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 transition-colors self-start sm:self-auto cursor-pointer"
            >
              Submit a Report
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-4">
            {services.map((service) => (
              <div
                key={service.title}
                className={`rounded-xl border border-slate-200 bg-white p-6 ${service.span}`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 border border-teal-100">
                  {service.icon}
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{service.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{service.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Information */}
      <section id="contact" className="border-t border-slate-200 bg-white py-16 lg:py-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-5">
            <span className="text-xs font-bold tracking-wider text-teal-700 uppercase">
              Contact Information
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Municipal Support Helpdesk
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Have questions about an existing complaint ID or citizen account access? Reach out to
              our public grievance support office.
            </p>

            <div className="mt-8 space-y-5 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 text-teal-700 shrink-0" />
                <div>
                  <div className="font-semibold text-slate-900">Municipal Civic Center</div>
                  <div className="text-slate-600">100 Civic Plaza, Public Works Wing, Sector 4</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 text-teal-700 shrink-0" />
                <div>
                  <div className="font-semibold text-slate-900">Toll-Free Helpline</div>
                  <div className="text-slate-600">1800-120-4500 (Mon–Sat, 8:00 AM – 8:00 PM)</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 text-teal-700 shrink-0" />
                <div>
                  <div className="font-semibold text-slate-900">Support Email</div>
                  <div className="text-slate-600">support@civicconnect.gov.in</div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleContactSubmit}
              className="rounded-xl border border-slate-200 bg-slate-50 p-6 sm:p-8"
            >
              <h3 className="text-lg font-bold text-slate-900">Send a Helpdesk Inquiry</h3>
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contactName" className="block text-sm font-semibold text-slate-700">
                    Full Name
                  </label>
                  <input
                    id="contactName"
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Enter your name"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="contactEmail" className="block text-sm font-semibold text-slate-700">
                    Email Address
                  </label>
                  <input
                    id="contactEmail"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                    required
                  />
                </div>
              </div>
              <div className="mt-4">
                <label htmlFor="contactMsg" className="block text-sm font-semibold text-slate-700">
                  Message
                </label>
                <textarea
                  id="contactMsg"
                  rows={4}
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder="Write your question or inquiry..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                  required
                />
              </div>
              <button
                type="submit"
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 transition-colors cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span>Send Inquiry</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-emerald-950 text-emerald-100">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="flex items-center gap-2 text-base font-bold text-white">
                <Building2 className="h-5 w-5 text-teal-400" />
                <span>CivicConnect</span>
              </div>
              <p className="mt-3 text-sm text-emerald-200/80 leading-relaxed">
                Connecting Citizens, Building Better Communities. Smart public issue reporting and
                transparent municipal resolution.
              </p>
            </div>

            <div>
              <h4 className="text-sm font-bold text-white">Navigation</h4>
              <ul className="mt-3 space-y-2 text-sm text-emerald-200/80">
                <li><a href="#home" className="hover:text-white">Home</a></li>
                <li><a href="#about" className="hover:text-white">About Us</a></li>
                <li><a href="#how-it-works" className="hover:text-white">How It Works</a></li>
                <li><a href="#services" className="hover:text-white">Services</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-bold text-white">Citizen Portal</h4>
              <ul className="mt-3 space-y-2 text-sm text-emerald-200/80">
                <li>
                  <button type="button" onClick={() => onNavigate('/register')} className="hover:text-white cursor-pointer">
                    Citizen Registration
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate('/login')} className="hover:text-white cursor-pointer">
                    Citizen Login
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate('/report-complaint')} className="hover:text-white cursor-pointer">
                    Report an Issue
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate('/track-complaint')} className="hover:text-white cursor-pointer">
                    Track Complaint
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-bold text-white">Administration</h4>
              <ul className="mt-3 space-y-2 text-sm text-emerald-200/80">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('/admin-login')}
                    className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer"
                  >
                    <ShieldCheck className="h-4 w-4 text-teal-400" />
                    <span>Administrator Login</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('/admin-dashboard')}
                    className="hover:text-white cursor-pointer"
                  >
                    Admin Dashboard
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col justify-between gap-2 border-t border-emerald-900 pt-6 text-xs text-emerald-300/80 sm:flex-row">
            <span>&copy; {new Date().getFullYear()} CivicConnect – Smart Public Issue Reporting System.</span>
            <span>Firebase Cloud Firestore · Authentication · Storage</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
