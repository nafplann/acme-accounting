import { Injectable } from '@nestjs/common';
import fs from 'fs/promises';
import path from 'path';
import { performance } from 'perf_hooks';

interface CsvData {
  date: string;
  account: string;
  description: string;
  debit: number;
  credit: number;
}

@Injectable()
export class ReportsService {
  private states = {
    accounts: 'idle',
    yearly: 'idle',
    fs: 'idle',
  };
  private cachedData: CsvData[] | null = null;
  private cacheTimestamp: number = 0;

  state(scope: keyof typeof this.states): string {
    return this.states[scope];
  }

  // Method to clear cache when data changes
  clearCache() {
    this.cachedData = null;
    this.cacheTimestamp = 0;
  }

  private async loadAllCsvData(): Promise<CsvData[]> {
    const tmpDir = 'tmp';
    const files = await fs.readdir(tmpDir);
    const csvFiles = files.filter((file) => file.endsWith('.csv'));

    // Read all files in parallel for better performance
    const fileContents = await Promise.all(
      csvFiles.map((file) => fs.readFile(path.join(tmpDir, file), 'utf-8')),
    );

    const allData: CsvData[] = [];

    // Process all file contents
    fileContents.forEach((content) => {
      const lines = content.trim().split('\n');
      for (const line of lines) {
        const [date, account, description, debit, credit] = line.split(',');
        allData.push({
          date,
          account,
          description,
          debit: parseFloat(debit || '0'),
          credit: parseFloat(credit || '0'),
        });
      }
    });

    return allData;
  }

  private async getCachedData(): Promise<CsvData[]> {
    const now = Date.now();
    const tenMinsAgo = 10 * 60 * 1000;

    // Cache data for 10 minutes
    if (this.cachedData && now - this.cacheTimestamp < tenMinsAgo) {
      return this.cachedData;
    }

    this.cachedData = await this.loadAllCsvData();
    this.cacheTimestamp = Date.now();
    return this.cachedData;
  }

  start() {
    void (async () => {
      // init cache
      await this.getCachedData();

      await this.accounts();
      await this.yearly();
      await this.fs();
    })();
  }

  async accounts() {
    this.states.accounts = 'starting';
    const start = performance.now();
    const outputFile = 'out/accounts.csv';

    // Use cached data for better performance
    const data = await this.getCachedData();
    const accountBalances: Record<string, number> = {};

    // Process data more efficiently
    for (const row of data) {
      if (!accountBalances[row.account]) {
        accountBalances[row.account] = 0;
      }
      accountBalances[row.account] += row.debit - row.credit;
    }

    const output = ['Account,Balance'];
    for (const [account, balance] of Object.entries(accountBalances)) {
      output.push(`${account},${balance.toFixed(2)}`);
    }

    await fs.writeFile(outputFile, output.join('\n'));
    this.states.accounts = `finished in ${((performance.now() - start) / 1000).toFixed(2)}`;
  }

  async yearly() {
    this.states.yearly = 'starting';
    const start = performance.now();
    const outputFile = 'out/yearly.csv';

    // Use cached data for better performance
    const data = await this.getCachedData();
    const cashByYear: Record<string, number> = {};

    // Process data more efficiently - filter for Cash accounts only
    for (const row of data) {
      if (row.account === 'Cash') {
        const year = new Date(row.date).getFullYear();
        if (!cashByYear[year]) {
          cashByYear[year] = 0;
        }
        cashByYear[year] += row.debit - row.credit;
      }
    }

    const output = ['Financial Year,Cash Balance'];
    Object.keys(cashByYear)
      .sort()
      .forEach((year) => {
        output.push(`${year},${cashByYear[year].toFixed(2)}`);
      });

    await fs.writeFile(outputFile, output.join('\n'));
    this.states.yearly = `finished in ${((performance.now() - start) / 1000).toFixed(2)}`;
  }

  async fs() {
    this.states.fs = 'starting';
    const start = performance.now();
    const outputFile = 'out/fs.csv';
    const categories = {
      'Income Statement': {
        Revenues: ['Sales Revenue'],
        Expenses: [
          'Cost of Goods Sold',
          'Salaries Expense',
          'Rent Expense',
          'Utilities Expense',
          'Interest Expense',
          'Tax Expense',
        ],
      },
      'Balance Sheet': {
        Assets: [
          'Cash',
          'Accounts Receivable',
          'Inventory',
          'Fixed Assets',
          'Prepaid Expenses',
        ],
        Liabilities: [
          'Accounts Payable',
          'Loan Payable',
          'Sales Tax Payable',
          'Accrued Liabilities',
          'Unearned Revenue',
          'Dividends Payable',
        ],
        Equity: ['Common Stock', 'Retained Earnings'],
      },
    };

    // Initialize balances using Set for faster lookup
    const accountsSet = new Set<string>();
    const balances: Record<string, number> = {};
    for (const section of Object.values(categories)) {
      for (const group of Object.values(section)) {
        for (const account of group) {
          accountsSet.add(account);
          balances[account] = 0;
        }
      }
    }

    // Use cached data for better performance
    const data = await this.getCachedData();

    // Process data more efficiently with Set lookup
    for (const row of data) {
      if (accountsSet.has(row.account)) {
        balances[row.account] += row.debit - row.credit;
      }
    }

    const output: string[] = [];
    output.push('Basic Financial Statement');
    output.push('');
    output.push('Income Statement');
    let totalRevenue = 0;
    let totalExpenses = 0;
    for (const account of categories['Income Statement']['Revenues']) {
      const value = balances[account] || 0;
      output.push(`${account},${value.toFixed(2)}`);
      totalRevenue += value;
    }
    for (const account of categories['Income Statement']['Expenses']) {
      const value = balances[account] || 0;
      output.push(`${account},${value.toFixed(2)}`);
      totalExpenses += value;
    }
    output.push(`Net Income,${(totalRevenue - totalExpenses).toFixed(2)}`);
    output.push('');
    output.push('Balance Sheet');
    let totalAssets = 0;
    let totalLiabilities = 0;
    let totalEquity = 0;
    output.push('Assets');
    for (const account of categories['Balance Sheet']['Assets']) {
      const value = balances[account] || 0;
      output.push(`${account},${value.toFixed(2)}`);
      totalAssets += value;
    }
    output.push(`Total Assets,${totalAssets.toFixed(2)}`);
    output.push('');
    output.push('Liabilities');
    for (const account of categories['Balance Sheet']['Liabilities']) {
      const value = balances[account] || 0;
      output.push(`${account},${value.toFixed(2)}`);
      totalLiabilities += value;
    }
    output.push(`Total Liabilities,${totalLiabilities.toFixed(2)}`);
    output.push('');
    output.push('Equity');
    for (const account of categories['Balance Sheet']['Equity']) {
      const value = balances[account] || 0;
      output.push(`${account},${value.toFixed(2)}`);
      totalEquity += value;
    }
    output.push(
      `Retained Earnings (Net Income),${(totalRevenue - totalExpenses).toFixed(2)}`,
    );
    totalEquity += totalRevenue - totalExpenses;
    output.push(`Total Equity,${totalEquity.toFixed(2)}`);
    output.push('');
    output.push(
      `Assets = Liabilities + Equity, ${totalAssets.toFixed(2)} = ${(totalLiabilities + totalEquity).toFixed(2)}`,
    );
    await fs.writeFile(outputFile, output.join('\n'));
    this.states.fs = `finished in ${((performance.now() - start) / 1000).toFixed(2)}`;
  }
}
