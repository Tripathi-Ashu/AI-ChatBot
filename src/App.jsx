
import ScoutWidget from './components/ScoutWidget/ScoutWidget';
import './App.css';

function App() {
  return (
    <div className="app">
      {/* AI Chatbot Widget */}
      <ScoutWidget
        pageContext={{
          product: 'GovCon360',
          pageTitle: document.title,
          pageUrl: window.location.href,
        }}
      />
    </div>
  );
}

export default App;
