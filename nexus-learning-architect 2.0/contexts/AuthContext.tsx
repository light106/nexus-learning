import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';

interface AuthContextType {
  user: User | null;
  login: (email: string, pass: string) => Promise<void>;
  register: (name: string, email: string, pass: string) => Promise<void>;
  googleLogin: () => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // Check for existing session
    const storedUser = localStorage.getItem('nexus_current_user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, pass: string) => {
    return new Promise<void>((resolve, reject) => {
      setTimeout(() => {
        const users = JSON.parse(localStorage.getItem('nexus_users') || '[]');
        const foundUser = users.find((u: any) => u.email === email && u.password === pass);
        
        if (foundUser) {
          const { password, ...userWithoutPass } = foundUser;
          setUser(userWithoutPass);
          localStorage.setItem('nexus_current_user', JSON.stringify(userWithoutPass));
          resolve();
        } else {
          reject(new Error('Invalid email or password'));
        }
      }, 800);
    });
  };

  const register = async (name: string, email: string, pass: string) => {
    return new Promise<void>((resolve, reject) => {
      setTimeout(() => {
        const users = JSON.parse(localStorage.getItem('nexus_users') || '[]');
        if (users.find((u: any) => u.email === email)) {
          reject(new Error('Email already exists'));
          return;
        }
        
        const newUser = { id: Date.now().toString(), name, email, password: pass };
        users.push(newUser);
        localStorage.setItem('nexus_users', JSON.stringify(users));
        
        const { password, ...userWithoutPass } = newUser;
        setUser(userWithoutPass);
        localStorage.setItem('nexus_current_user', JSON.stringify(userWithoutPass));
        resolve();
      }, 800);
    });
  };

  const googleLogin = async () => {
    return new Promise<void>((resolve) => {
      setTimeout(() => {
        const mockGoogleUser: User = {
          id: 'google-123',
          name: 'Google User',
          email: 'user@gmail.com',
          avatar: 'https://lh3.googleusercontent.com/a/default-user=s96-c'
        };
        setUser(mockGoogleUser);
        localStorage.setItem('nexus_current_user', JSON.stringify(mockGoogleUser));
        resolve();
      }, 1000);
    });
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('nexus_current_user');
  };

  return (
    <AuthContext.Provider value={{ user, login, register, googleLogin, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};