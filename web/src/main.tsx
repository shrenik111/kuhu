import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import { SessionProvider, StartAtTop } from './hooks.tsx'
import { CheckPage } from './pages/CheckPage.tsx'
import { ClassesPage } from './pages/ClassesPage.tsx'
import { HerePage } from './pages/HerePage.tsx'
import { ListenPage } from './pages/ListenPage.tsx'
import { LostPage } from './pages/LostPage.tsx'
import { NoticePage } from './pages/NoticePage.tsx'
import { OfficePage } from './pages/OfficePage.tsx'
import { PlayPage } from './pages/PlayPage.tsx'
import { RoundPage } from './pages/RoundPage.tsx'
import { SignInPage } from './pages/SignInPage.tsx'
import { SoundTestPage } from './pages/SoundTestPage.tsx'
import { WritePage } from './pages/WritePage.tsx'
import './theme.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SessionProvider>
      <BrowserRouter>
        <StartAtTop />
        <Routes>
          <Route path="/" element={<ListenPage />} />
          <Route path="/check" element={<CheckPage />} />
          <Route path="/n/:code" element={<NoticePage />} />
          <Route path="/play/:code" element={<PlayPage />} />
          <Route path="/sign-in" element={<SignInPage />} />
          <Route path="/office" element={<OfficePage />} />
          <Route path="/office/write" element={<WritePage />} />
          <Route path="/office/change/:code" element={<WritePage />} />
          <Route path="/classes" element={<ClassesPage />} />
          <Route path="/round/:id" element={<RoundPage />} />
          <Route path="/here" element={<HerePage />} />
          <Route path="/sound-test" element={<SoundTestPage />} />
          <Route path="*" element={<LostPage />} />
        </Routes>
      </BrowserRouter>
    </SessionProvider>
  </StrictMode>,
)
