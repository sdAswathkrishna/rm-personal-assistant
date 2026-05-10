import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import Sidebar from './components/layout/Sidebar'
import MorningBriefing from './pages/MorningBriefing'
import PriorityStack from './pages/PriorityStack'
import EmailIntelligence from './pages/EmailIntelligence'
import VoiceIntelligence from './pages/VoiceIntelligence'
import AvatarMeetings from './pages/AvatarMeetings'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="flex h-screen overflow-hidden bg-bg-main">
          <Sidebar />
          <main className="flex-1 overflow-y-auto">
            <Routes>
              <Route path="/" element={<MorningBriefing />} />
              <Route path="/priority" element={<PriorityStack />} />
              <Route path="/email" element={<EmailIntelligence />} />
              <Route path="/voice-intelligence" element={<VoiceIntelligence />} />
              <Route path="/avatar-meetings" element={<AvatarMeetings />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  )
}
