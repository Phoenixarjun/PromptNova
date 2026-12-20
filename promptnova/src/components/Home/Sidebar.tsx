"use client";

import React, { useState, useCallback, useSyncExternalStore } from 'react';
import CryptoJS from 'crypto-js';
import { Settings, Eye, EyeOff, Info } from 'lucide-react';
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  PROVIDERS_LIST,
  getProviderConfig,
  getDefaultModelForProvider,
  getApiKeyStorageKey,
  getAccountIdStorageKey,
  setPasswordCookie,
  clearPasswordCookie,
} from '@/data/providersConfig';

interface SidebarProps {
  selectedProvider: string;
  setSelectedProvider: (provider: string) => void;
  selectedModel: string;
  setSelectedModel: (model: string) => void;
}

const MASKED_VALUE = '********************';
const STORAGE_CHANGE_EVENT = 'promptnova-credentials-change';

const subscribeStorage = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener(STORAGE_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(STORAGE_CHANGE_EVENT, callback);
  };
};

const notifyStorageChange = () => {
  window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
};

export const Sidebar: React.FC<SidebarProps> = ({
  selectedProvider,
  setSelectedProvider,
  selectedModel,
  setSelectedModel,
}) => {
  const providerConfig = getProviderConfig(selectedProvider);
  const requiresAccountId = Boolean(providerConfig.requiresAccountId);

  const isKeySaved = useSyncExternalStore(
    subscribeStorage,
    () => Boolean(localStorage.getItem(getApiKeyStorageKey(selectedProvider))),
    () => false
  );
  const isAccountIdSaved = useSyncExternalStore(
    subscribeStorage,
    () => requiresAccountId && Boolean(localStorage.getItem(getAccountIdStorageKey(selectedProvider))),
    () => false
  );

  const [apiKeyDraft, setApiKeyDraft] = useState('');
  const [accountIdDraft, setAccountIdDraft] = useState('');
  const [editOverride, setEditOverride] = useState<boolean | null>(null);

  const [isPrompting, setIsPrompting] = useState(false);
  const [password, setPassword] = useState('');
  const [promptConfig, setPromptConfig] = useState({ title: '', action: '' });
  const [promptError, setPromptError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verifiedPassword, setVerifiedPassword] = useState<string | null>(null);

  const isEditing = editOverride ?? !isKeySaved;
  const apiKeyInput = isEditing ? apiKeyDraft : MASKED_VALUE;
  const accountIdInput = isEditing ? accountIdDraft : (isAccountIdSaved ? MASKED_VALUE : '');

  const resetPrompt = useCallback(() => {
    setIsPrompting(false);
    setPassword('');
    setPromptError('');
    setShowPassword(false);
    setPromptConfig({ title: '', action: '' });
  }, []);

  const handleProviderChange = (provider: string) => {
    setSelectedProvider(provider);
    setSelectedModel(getDefaultModelForProvider(provider));
    setEditOverride(null);
    setApiKeyDraft('');
    setAccountIdDraft('');
    setVerifiedPassword(null);
    resetPrompt();
  };

  const saveEncryptedCredentials = (pwd: string) => {
    const encryptedKey = CryptoJS.AES.encrypt(apiKeyDraft.trim(), pwd).toString();
    localStorage.setItem(getApiKeyStorageKey(selectedProvider), encryptedKey);

    if (requiresAccountId) {
      const encryptedAccountId = CryptoJS.AES.encrypt(accountIdDraft.trim(), pwd).toString();
      localStorage.setItem(getAccountIdStorageKey(selectedProvider), encryptedAccountId);
    }

    setPasswordCookie(selectedProvider, pwd);
    notifyStorageChange();
    setEditOverride(false);
    setVerifiedPassword(null);
    setApiKeyDraft('');
    setAccountIdDraft('');
    resetPrompt();
  };

  const performEdit = (pwd: string) => {
    const encryptedKey = localStorage.getItem(getApiKeyStorageKey(selectedProvider));

    if (!encryptedKey) {
      setPromptError("Encrypted key not found. Please save it again.");
      return;
    }

    try {
      const decryptedBytes = CryptoJS.AES.decrypt(encryptedKey, pwd);
      const decryptedKey = decryptedBytes.toString(CryptoJS.enc.Utf8);

      if (!decryptedKey) {
        setPromptError('Incorrect password.');
        return;
      }

      let decryptedAccountId = '';
      if (requiresAccountId) {
        const encryptedAccountId = localStorage.getItem(getAccountIdStorageKey(selectedProvider));
        if (encryptedAccountId) {
          decryptedAccountId = CryptoJS.AES.decrypt(encryptedAccountId, pwd).toString(CryptoJS.enc.Utf8);
        }
      }

      setApiKeyDraft(decryptedKey);
      setAccountIdDraft(decryptedAccountId);
      setEditOverride(true);
      setVerifiedPassword(pwd);
      setPasswordCookie(selectedProvider, pwd);
      resetPrompt();
    } catch {
      setPromptError("Decryption failed. The key might be corrupted or password is wrong.");
    }
  };

  const performDelete = (pwd: string) => {
    const storageKey = getApiKeyStorageKey(selectedProvider);
    const encryptedKey = localStorage.getItem(storageKey);
    if (!encryptedKey) {
      setPromptError("Key not found.");
      return;
    }

    try {
      const decryptedBytes = CryptoJS.AES.decrypt(encryptedKey, pwd);
      const decryptedKey = decryptedBytes.toString(CryptoJS.enc.Utf8);

      if (!decryptedKey) {
        setPromptError('Incorrect password.');
        return;
      }

      localStorage.removeItem(storageKey);
      localStorage.removeItem(getAccountIdStorageKey(selectedProvider));
      clearPasswordCookie(selectedProvider);
      notifyStorageChange();
      setApiKeyDraft('');
      setAccountIdDraft('');
      setEditOverride(null);
      setVerifiedPassword(null);
      resetPrompt();
    } catch {
      setPromptError("Decryption failed. The key might be corrupted or password is wrong.");
    }
  };

  const handlePasswordSubmit = () => {
    if (!password) {
      setPromptError('Password cannot be empty.');
      return;
    }
    setPromptError('');

    switch (promptConfig.action) {
      case 'save_new':
        saveEncryptedCredentials(password);
        break;
      case 'edit':
        performEdit(password);
        break;
      case 'delete':
        performDelete(password);
        break;
    }
  };

  const hasValidCredentialsInput =
    Boolean(apiKeyDraft.trim()) &&
    apiKeyDraft !== MASKED_VALUE &&
    (!requiresAccountId || (Boolean(accountIdDraft.trim()) && accountIdDraft !== MASKED_VALUE));

  const handleSaveClick = () => {
    if (!hasValidCredentialsInput) return;

    if (isKeySaved && isEditing && verifiedPassword) {
      saveEncryptedCredentials(verifiedPassword);
    } else if (!isKeySaved) {
      setPromptConfig({ title: 'Set a Password to Secure Your Key', action: 'save_new' });
      setIsPrompting(true);
    }
  };

  const handleEditClick = () => {
    setPromptConfig({ title: 'Enter Password to Edit Key', action: 'edit' });
    setIsPrompting(true);
  };

  const handleDeleteClick = () => {
    setPromptConfig({ title: 'Enter Password to Delete Key', action: 'delete' });
    setIsPrompting(true);
  };

  const handleCancelEdit = () => {
    setEditOverride(false);
    setVerifiedPassword(null);
    setApiKeyDraft('');
    setAccountIdDraft('');
  };

  const PasswordPrompt = () => (
    <div className="mt-4 p-4 bg-gray-200 dark:bg-gray-800 rounded-md border border-gray-300 dark:border-gray-700">
      <h3 className="text-sm font-semibold mb-2 text-gray-800 dark:text-gray-200">{promptConfig.title}</h3>
      <div className="relative">
        <input
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handlePasswordSubmit()}
          className="w-full p-2 pr-10 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 rounded-md text-sm"
          placeholder="Enter password"
          autoFocus
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          aria-label={showPassword ? "Hide password" : "Show password"}
        >
          {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>
      {promptError && <p className="text-red-600 text-xs mt-1">{promptError}</p>}
      <div className="flex space-x-2 mt-2">
        <button onClick={handlePasswordSubmit} className="flex-1 bg-gray-800 dark:bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 dark:hover:bg-blue-700 text-sm font-medium">
          Confirm
        </button>
        <button onClick={resetPrompt} className="flex-1 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 px-4 py-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-600 text-sm font-medium">
          Cancel
        </button>
      </div>
    </div>
  );

  const renderButtons = () => {
    if (isPrompting) {
      return <PasswordPrompt />;
    }

    if (isEditing) {
      if (isKeySaved) {
        return (
          <div className="flex space-x-2">
            <button
              onClick={handleSaveClick}
              disabled={!hasValidCredentialsInput}
              className="flex-1 bg-gray-800 dark:bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 dark:hover:bg-blue-700 text-sm font-semibold transition-colors disabled:bg-gray-400 dark:disabled:bg-gray-500"
            >
              Save
            </button>
            <button onClick={handleCancelEdit} className="flex-1 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 px-4 py-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-600 text-sm font-medium">
              Cancel
            </button>
          </div>
        );
      }
      return (
        <button
          onClick={handleSaveClick}
          className="w-full bg-gray-800 dark:bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 dark:hover:bg-blue-700 text-sm font-semibold transition-colors disabled:bg-gray-400 dark:disabled:bg-gray-500"
          disabled={!hasValidCredentialsInput}
        >
          Save Key
        </button>
      );
    }

    if (isKeySaved) {
      return (
        <div className="flex space-x-2">
          <button onClick={handleEditClick} className="flex-1 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 px-4 py-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-600 text-sm font-medium transition-colors">
            Edit
          </button>
          <button onClick={handleDeleteClick} className="flex-1 bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 text-sm font-medium transition-colors">
            Delete
          </button>
        </div>
      );
    }

    return null;
  };

  return (
    <aside className="w-full md:w-64 lg:w-72 flex-shrink-0 bg-gray-100 dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 p-6">
      <div className="space-y-4 sticky top-24">
        <div className="flex items-center gap-2">
          <Settings className="h-5 w-5 text-gray-600" />
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Settings</h2>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <Label htmlFor="provider-select" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Choose Provider
            </Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="h-6 w-6">
                  <Info className="h-4 w-4" />
                  <span className="sr-only">Provider Information</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80" side="top">
                <div className="flex flex-col space-y-2 text-sm">
                  <h4 className="font-semibold">Provider Recommendations</h4>
                  {PROVIDERS_LIST.map((provider) => (
                    <p key={provider.id}>
                      <span className="font-bold">{provider.name}:</span> {provider.description}
                    </p>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          </div>
          <Select value={selectedProvider} onValueChange={handleProviderChange}>
            <SelectTrigger id="provider-select" className="w-full mt-2">
              <SelectValue placeholder="Select a provider" />
            </SelectTrigger>
            <SelectContent>
              {PROVIDERS_LIST.map((provider) => (
                <SelectItem key={provider.id} value={provider.id}>
                  {provider.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="model-select" className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Choose Model
          </Label>
          <Select value={selectedModel} onValueChange={setSelectedModel}>
            <SelectTrigger id="model-select" className="w-full mt-2">
              <SelectValue placeholder="Select a model" />
            </SelectTrigger>
            <SelectContent>
              {providerConfig.models.map((model) => (
                <SelectItem key={model.value} value={model.value}>
                  {model.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {requiresAccountId && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label htmlFor="account-id-input" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Cloudflare Account ID
              </Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-6 w-6">
                    <Info className="h-4 w-4" />
                    <span className="sr-only">Cloudflare Account ID Instructions</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80" side="top">
                  <div className="flex flex-col space-y-2 text-sm">
                    <h4 className="font-semibold">How to find your Cloudflare Account ID</h4>
                    <p>
                      Go to your{" "}
                      <a
                        href="https://dash.cloudflare.com/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-500 hover:underline"
                      >
                        Cloudflare Dashboard
                      </a>
                      , open Workers &amp; Pages, and copy your Account ID from the right sidebar.
                    </p>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
            <div className="relative">
              <Input
                id="account-id-input"
                type={isEditing ? 'text' : 'password'}
                className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-500 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 text-sm"
                value={accountIdInput}
                onChange={(e) => setAccountIdDraft(e.target.value)}
                placeholder="Enter your Cloudflare Account ID"
                readOnly={!isEditing}
              />
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-2">
            <Label htmlFor="api-key-input" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {providerConfig.apiKeyLabel}
            </Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="h-6 w-6">
                  <Info className="h-4 w-4" />
                  <span className="sr-only">API Key Instructions</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80" side="top">
                <div className="flex flex-col space-y-2 text-sm">
                  <h4 className="font-semibold">How to get your {providerConfig.apiKeyLabel}</h4>
                  <p>
                    Go to{" "}
                    <a
                      href={providerConfig.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-500 hover:underline"
                    >
                      the official website
                    </a>, create an account, and generate your API key.
                  </p>
                </div>
              </PopoverContent>
            </Popover>
          </div>
          <div className="relative">
            <Input
              id="api-key-input"
              type={isEditing ? 'text' : 'password'}
              className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-500 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 text-sm"
              value={apiKeyInput}
              onChange={(e) => setApiKeyDraft(e.target.value)}
              placeholder={providerConfig.apiKeyPlaceholder}
              readOnly={!isEditing}
            />
          </div>
        </div>

        {renderButtons()}

        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
          Your API key is stored securely in your browser&apos;s local storage and is never sent to our servers.
        </p>
      </div>
    </aside>
  );
};
