
import { useState } from 'react';
import { Button } from './shared/components/Button';

function App() {
  const [loading, setLoading] = useState(false);

  const handleSave = () => {
    setLoading(true);

    setTimeout(() => {
      setLoading(false);
    }, 2000);
  };

  return (
    <>
    <Button variant='secondary'>Guardar</Button>
    </>
    
  );
}

export default App;
