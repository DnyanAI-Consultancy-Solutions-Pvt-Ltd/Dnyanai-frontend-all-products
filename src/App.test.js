import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Login from './components/login';
import Home from './pages/Home';
import ContactForm from './components/ContactForm';
import PrivacyPage from './components/PrivacyPage';
import TermsPage from './components/TermsPage';
import Agent from './components/Agent';
import BankingAgent from './components/BankingAgent';
import Educagent from './components/Educagent';
import RagCards from './components/RagCards';

jest.mock('react-markdown', () => ({
  __esModule: true,
  default: ({ children }) => <>{children}</>,
}));

describe('Login', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('shows the backend error when login response is plain text or non-JSON', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: jest.fn().mockResolvedValue('Unauthorized'),
    });

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText(/Enter Email \/ Username/i), {
      target: { value: 'student@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Enter Password/i), {
      target: { value: 'wrongpass' },
    });

    fireEvent.click(screen.getByRole('button', { name: /login/i }));

    await waitFor(() => {
      expect(screen.getByText(/unauthorized/i)).toBeInTheDocument();
    });
  });
});

describe('Home', () => {
  test('opens the contact form from Start a project', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /start a project/i }));

    expect(screen.getByText(/avg response: 1 business day/i)).toBeInTheDocument();
  });

  test('opens the contact form from a solution link', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /plan a build/i }));
    fireEvent.click(screen.getByRole('button', { name: /discuss a chatbot build/i }));

    expect(screen.getByText(/avg response: 1 business day/i)).toBeInTheDocument();
  });

  describe('Contact form navigation', () => {
    const renderLegalPageAndContactRoute = (page) =>
      render(
        <MemoryRouter initialEntries={[`/${page}`]}>
          <Routes>
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/contact" element={<ContactForm />} />
          </Routes>
        </MemoryRouter>
      );

    test.each([
      ['privacy', 'link', /contact us/i],
      ['terms', 'button', /contact us/i],
    ])('opens the contact form from the %s page', (page, role, buttonName) => {
      renderLegalPageAndContactRoute(page);

      fireEvent.click(screen.getByRole(role, { name: buttonName }));

      expect(screen.getByText(/avg response: 1 business day/i)).toBeInTheDocument();
    });

    test.each([
      ['/agent', <Agent />],
      ['/bankingagent', <BankingAgent />],
    ])('opens the contact form from %s', (page, pageElement) => {
      render(
        <MemoryRouter initialEntries={[page]}>
          <Routes>
            <Route path={page} element={pageElement} />
            <Route path="/contact" element={<ContactForm />} />
          </Routes>
        </MemoryRouter>
      );

      fireEvent.click(screen.getByRole('button', { name: /contact us/i }));

      expect(screen.getByText(/avg response: 1 business day/i)).toBeInTheDocument();
    });

    test.each([
      ['/educagent', <Educagent />],
      ['/rag-cards', <RagCards />],
      ['/bankingagent', <BankingAgent />],
    ])('opens the contact form from %s Contact Us', (page, pageElement) => {
      render(
        <MemoryRouter initialEntries={[page]}>
          <Routes>
            <Route path={page} element={pageElement} />
            <Route path="/contact" element={<ContactForm />} />
          </Routes>
        </MemoryRouter>
      );

      fireEvent.click(screen.getByRole('button', { name: /contact us/i }));

      expect(screen.getByText(/avg response: 1 business day/i)).toBeInTheDocument();
    });
  });

  test('keeps the contact form toggle working after it is closed', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /get in touch \/ open form/i }));
    expect(screen.getByText(/avg response: 1 business day/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /close form/i }));

    fireEvent.click(screen.getByRole('button', { name: /start a project/i }));
    expect(screen.getByText(/avg response: 1 business day/i)).toBeInTheDocument();
  });

  test('opens Career Counselling from the navbar', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /talk to us/i }));

    expect(screen.getByRole('heading', { name: /career counseling/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /ask a question/i })).toBeInTheDocument();
  });

  test('opens Career Counselling from the Engage section', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /talk with us/i }));

    expect(screen.getByRole('heading', { name: /career counseling/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /ask a question/i })).toBeInTheDocument();
  });
});
