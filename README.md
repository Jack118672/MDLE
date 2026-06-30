# MLDE Protein Therapy Optimizer

A browser-based app for exploring how machine learning-guided directed evolution
(MLDE) could support personalized protein therapies.

The main question:

> How can MLDE make protein-based therapies more efficient, precise, and
> adaptable to individual diseases and patient needs?

## What the app does

- Simulates baseline versus MLDE-optimized protein therapy profiles.
- Ranks candidate variants by potency, safety, stability, target fit, and
  manufacturing score.
- Lets you import your own JSON or CSV variant data.
- Exports the current run as a JSON report.
- Connects the app to research examples on antibodies, AAV capsids, and
  CRISPR-Cas engineering.
- Includes an ethics section about cost, speed, and equal access to personalized
  treatments.

## Add your own data

Use either `data/sample-variants.json` or `data/variant-template.csv` as a
starting point.

Required columns or fields:

- `name`
- `mutation`
- `potency`
- `safety`
- `stability`
- `target`
- `manufacturing`

Scores should be numbers from 0 to 100. The app automatically calculates an
overall score if you do not provide one.

## Run locally

Open `index.html` in your browser.

You can also run a local server:

```bash
npm start
```

Then open `http://localhost:3000`.

## Put it on GitHub

1. Create a new GitHub repository.
2. Upload this whole `mlde-protein-therapy-app` folder.
3. In the repository settings, enable GitHub Pages.
4. Set Pages to deploy from the `main` branch and root folder.

## Research used in the site

- Hie et al. (2024), "Efficient evolution of human antibodies from general
  protein language models"
  https://www.nature.com/articles/s41587-023-01763-2
- Makowski et al. (2022), "Co-optimization of therapeutic antibody affinity and
  specificity using machine learning models that generalize to novel mutational
  space"
  https://www.nature.com/articles/s41467-022-31457-3
- Eid et al. (2024), "Systematic multi-trait AAV capsid engineering for
  efficient gene delivery"
  https://www.nature.com/articles/s41467-024-50555-y
- Thean et al. (2022), "Machine learning-coupled combinatorial mutagenesis
  enables resource-efficient engineering of CRISPR-Cas9 genome editor
  activities"
  https://www.nature.com/articles/s41467-022-29874-5

## Note

This is an educational simulator. It is not a clinical tool and should not be
used for medical decision-making.
