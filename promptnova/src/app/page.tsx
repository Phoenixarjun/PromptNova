"use client";

import { useState } from 'react';
import Footer from '@/components/Footer';
import { Form } from '@/components/Home/Form';
import { HeroSection } from '@/components/Home/HeroSection';
import { ResultDisplay } from '@/components/Home/ResultDisplay';
import { Sidebar } from '@/components/Home/Sidebar';
import Navbar from '@/components/Navbar';
import { DEFAULT_PROVIDER, getDefaultModelForProvider } from '@/data/providersConfig';

export default function Home() {
  const [result, setResult] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedProvider, setSelectedProvider] = useState<string>(DEFAULT_PROVIDER);
  const [selectedModel, setSelectedModel] = useState<string>(() => getDefaultModelForProvider(DEFAULT_PROVIDER));

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-gray-900">
      <Navbar />
      <div className="flex flex-1 flex-col md:flex-row">
        <Sidebar
          selectedProvider={selectedProvider}
          setSelectedProvider={setSelectedProvider}
          selectedModel={selectedModel}
          setSelectedModel={setSelectedModel}
        />
        <main className="flex-1 bg-gray-50 dark:bg-gray-800/50">
          <HeroSection />
          <div className='p-10 '>
          <Form
            result={result}
            setResult={setResult}
            setIsLoading={setIsLoading}
            setError={setError}
            isLoading={isLoading}
            selectedProvider={selectedProvider}
            selectedModel={selectedModel}
          />
          <ResultDisplay result={result} isLoading={isLoading} error={error} />
          </div>

        </main>
      </div>
      <Footer />
    </div>
  );
}