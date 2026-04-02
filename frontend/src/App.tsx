import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { StoryGeneratorPage } from './pages/StoryGeneratorPage';
import { SceneGeneratorPage } from './pages/SceneGeneratorPage';
import { ImageGeneratorPage } from './pages/ImageGeneratorPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/story" element={<StoryGeneratorPage />} />
        <Route path="/scene" element={<SceneGeneratorPage />} />
        <Route path="/image" element={<ImageGeneratorPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
