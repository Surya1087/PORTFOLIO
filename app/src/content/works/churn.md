---
banner: ./churn.svg
---
Which customers are most likely to leave? I used IBM’s Telco Customer Churn data to compare five models, from a simple baseline to XGBoost.

The Streamlit dashboard lets users explore customer segments, estimate churn risk and inspect the factors behind each prediction.

[View source on GitHub](https://github.com/Surya1087/customer-churn-prediction-analytics)

Of 7,043 customers, 26.54% had left. XGBoost achieved a mean ROC-AUC of 0.85 in cross-validation. I also compared precision and recall to see how often the models missed departing customers or raised false alarms.
