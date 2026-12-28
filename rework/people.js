// Made-up households, the same in every mockup so they compare fairly. Plans are Compass plan objects (see engine.md).
window.PEOPLE = {
  couple: { name: 'Sam and Jo', you: 'Sam', partner: 'Jo', note: 'Sam is 58, Jo is 56. They own a home, Sam has a small pension.',
    plan: { hasPartner: true, currentAge: 58, retireAge: 64, spouseAge: 56, spouseRetireAge: 62, endAge: 92, coverPartner: true,
      salary: 96000, priorYearWages: 96000, savingsRate: 8, spouseSalary: 54000, spousePriorYearWages: 54000, spouseSavingsRate: 5,
      userPreTax: 340000, userRoth: 45000, spousePreTax: 120000, spouseRoth: 15000, taxable: 60000,
      spending: 58000, housingType: 'own', mortgagePayment: 1450, paymentIncludes: 'no', mortgageLastAge: 68, propertyTax: 7200,
      healthEach: true, healthPlan: 'own', spouseHealthPlan: 'own',
      ssBenefit: 31200, ssClaimAge: 67, spouseSS: 19200, spouseClaimAge: 67, pension: 9600, pensionStartAge: 65 } },
  rosa: { name: 'Rosa', you: 'Rosa', note: 'Rosa is 60 and on her own. She rents and has little saved.',
    plan: { hasPartner: false, currentAge: 60, retireAge: 65, endAge: 92, salary: 48000, priorYearWages: 48000, savingsRate: 5, employerContributionRate: 3,
      userPreTax: 96000, userRoth: 0, taxable: 14000, spending: 24000, housingType: 'rent', monthlyRent: 1250, propertyTax: 0, mortgagePayment: 0,
      healthEach: true, healthPlan: 'own', ssBenefit: 20400, ssClaimAge: 67, pension: 0, stateTaxRate: 0 } }
};
